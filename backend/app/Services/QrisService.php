<?php

namespace App\Services;

use App\Models\AppSetting;
use RuntimeException;

class QrisService
{
    public function dynamicPayload(int $amount): string
    {
        $static = trim((string) (AppSetting::where('key', 'qris_static_payload')->value('value') ?: env('QRIS_STATIC_PAYLOAD', '')));

        if ($static === '') {
            throw new RuntimeException('QRIS_STATIC_PAYLOAD belum diisi di file .env backend.');
        }

        if ($amount < 1) {
            throw new RuntimeException('Nominal QRIS tidak valid.');
        }

        if (substr($static, -8) !== '6304' . $this->crc16(substr($static, 0, -4))) {
            throw new RuntimeException('Checksum QRIS tidak sesuai.');
        }
        $payload = '';
        $amountText = (string) $amount;
        $amountField = '54' . str_pad((string) strlen($amountText), 2, '0', STR_PAD_LEFT) . $amountText;

        $foundCurrency = false;
        for ($offset = 0, $end = strlen($static) - 8; $offset < $end;) {
            $header = substr($static, $offset, 4);
            $size = 4 + (int) substr($header, 2);
            if (!ctype_digit($header) || strlen($header) !== 4 || $offset + $size > $end) {
                throw new RuntimeException('Struktur QRIS tidak valid.');
            }
            $tag = substr($header, 0, 2);
            $field = substr($static, $offset, $size);
            $offset += $size;
            if ($tag === '54') continue;
            $payload .= $tag === '01' ? '010212' : $field;
            if ($tag === '53') {
                $foundCurrency = true;
                $payload .= $amountField;
            }
        }
        if (!$foundCurrency) throw new RuntimeException('Mata uang QRIS tidak ditemukan.');
        $payload .= '6304';

        return $payload . $this->crc16($payload);
    }

    private function crc16(string $value): string
    {
        $crc = 0xFFFF;
        for ($i = 0, $length = strlen($value); $i < $length; $i++) {
            $crc ^= ord($value[$i]) << 8;
            for ($bit = 0; $bit < 8; $bit++) {
                $crc = ($crc & 0x8000) ? (($crc << 1) ^ 0x1021) : ($crc << 1);
                $crc &= 0xFFFF;
            }
        }

        return strtoupper(str_pad(dechex($crc), 4, '0', STR_PAD_LEFT));
    }
}
