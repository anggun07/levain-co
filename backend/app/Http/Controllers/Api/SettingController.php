<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AppSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SettingController extends Controller
{
    public function qris(): JsonResponse
    {
        $payloadSetting = AppSetting::where('key', 'qris_static_payload')->first();
        $merchantSetting = AppSetting::where('key', 'qris_merchant_name')->first();

        $payload = (string) ($payloadSetting?->value ?: env('QRIS_STATIC_PAYLOAD', ''));
        $merchantName = $this->merchantNameFromPayload($payload) ?: (string) ($merchantSetting?->value ?: 'Levain & Co.');

        return response()->json(['data' => [
            'payload' => $payload,
            'merchant_name' => $merchantName,
            'updated_at' => $payloadSetting?->updated_at?->toISOString(),
        ]]);
    }

    public function updateQris(Request $request): JsonResponse
    {
        $data = $request->validate(['payload' => ['required', 'string', 'min:30', 'max:5000']]);
        $payload = trim($data['payload']);
        $merchantName = $this->merchantNameFromPayload($payload);
        if ($merchantName === '') return response()->json(['message' => 'Nama merchant tidak ditemukan di QRIS. Gunakan QRIS merchant yang valid.'], 422);
        AppSetting::updateOrCreate(['key' => 'qris_static_payload'], ['value' => $payload]);
        AppSetting::updateOrCreate(['key' => 'qris_merchant_name'], ['value' => $merchantName]);
        return response()->json(['message' => 'Merchant QRIS aktif berhasil diperbarui. Order baru akan memakai merchant ini.']);
    }

    private function merchantNameFromPayload(string $payload): string
    {
        $payload = substr($payload, 0, -8);
        for ($offset = 0, $length = strlen($payload); $offset + 4 <= $length;) {
            $tag = substr($payload, $offset, 2);
            $sizeText = substr($payload, $offset + 2, 2);
            if (!ctype_digit($tag . $sizeText)) break;
            $size = (int) $sizeText;
            $value = substr($payload, $offset + 4, $size);
            if (strlen($value) !== $size) break;
            if ($tag === '59') return trim($value);
            $offset += 4 + $size;
        }
        return '';
    }
}
