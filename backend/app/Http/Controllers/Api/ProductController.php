<?php
namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
class ProductController extends Controller { public function index(): JsonResponse { return response()->json(['data' => Product::query()->with('category')->latest()->get()]); } public function store(Request $request): JsonResponse { $data = $request->validate(['category_id' => 'required|exists:categories,id', 'name' => 'required|string|max:150', 'description' => 'nullable|string', 'price' => 'required|integer|min:0', 'image' => 'nullable|string|max:3000000', 'is_available' => 'boolean']); return response()->json(['data' => Product::create($data)->load('category')], 201); } public function update(Request $request, Product $product): JsonResponse { $data = $request->validate(['category_id' => 'required|exists:categories,id', 'name' => 'required|string|max:150', 'description' => 'nullable|string', 'price' => 'required|integer|min:0', 'image' => 'nullable|string|max:3000000', 'is_available' => 'boolean']); $product->update($data); return response()->json(['data' => $product->refresh()->load('category')]); } public function destroy(Product $product): JsonResponse { $product->delete(); return response()->json(['message' => 'Product deleted']); } }

