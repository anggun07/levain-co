<?php
namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Services\OrderService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
class OrderController extends Controller {
    public function status(Order $order): JsonResponse
    {
        return response()->json($order->only(['payment_status', 'status']))
            ->header('Cache-Control', 'no-store');
    }
    public function index(): JsonResponse { return response()->json(['data' => Order::with('details.product')->latest()->get()]); }
    public function show(Order $order): JsonResponse { return response()->json(['data' => $order->load('details.product')]); }
    public function store(Request $request, OrderService $service): JsonResponse { return response()->json(['data' => $service->create($request->validate(['table_id' => 'required|integer', 'customer_name' => 'required|string|max:100', 'total_price' => 'required|integer', 'customer_note' => 'nullable|string', 'items' => 'nullable|array', 'items.*.product_id' => 'required_with:items|integer|exists:products,id', 'items.*.quantity' => 'required_with:items|integer|min:1', 'items.*.price' => 'required_with:items|integer|min:0']))->load('details.product')], 201); }
    public function advance(Order $order, OrderService $service): JsonResponse { return response()->json(['data' => $service->advance($order)]); }
    public function payment(Request $request, Order $order): JsonResponse { $data = $request->validate(['payment_method' => 'required|in:cash,debit,qris']); $order->update([...$data, 'payment_status' => 'paid', 'paid_at' => now()]); return response()->json(['data' => $order->refresh()]); }
    public function demoPayment(Order $order): JsonResponse { abort_unless((bool) env('DEMO_PAYMENT_MODE', false), 404, 'Demo payment is disabled.'); $order->update(['payment_method' => 'qris_demo', 'payment_status' => 'paid', 'paid_at' => now()]); return response()->json(['data' => $order->refresh(), 'demo' => true]); }
}

