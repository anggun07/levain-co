<?php
namespace App\Services;
use App\Models\Order;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
class OrderService {
    public function create(array $payload): Order { return DB::transaction(function () use ($payload) { $items = $payload['items'] ?? []; unset($payload['items']); $order = Order::create([...$payload, 'order_code' => 'LV-' . Str::upper(Str::random(5)), 'status' => 'new']); foreach ($items as $item) { $order->details()->create(['product_id' => $item['product_id'], 'quantity' => $item['quantity'], 'price' => $item['price'], 'subtotal' => $item['price'] * $item['quantity']]); } return $order->load('details.product'); }); }
    public function advance(Order $order): Order { $flow = ['new' => 'preparing', 'preparing' => 'ready', 'ready' => 'completed']; $order->update(['status' => $flow[$order->status] ?? $order->status]); return $order->refresh(); }
}

