<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Services\QrisService;
use Illuminate\Http\JsonResponse;

class QrisController extends Controller
{
    public function show(Order $order, QrisService $qris): JsonResponse
    {
        return response()->json([
            'data' => [
                'order_code' => $order->order_code,
                'amount' => $order->total_price,
                'payload' => $qris->dynamicPayload($order->total_price),
                'expires_at' => now()->addMinutes(15)->toISOString(),
            ],
        ]);
    }
}
