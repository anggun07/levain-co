<?php

use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\TableController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\QrisController;
use App\Http\Controllers\Api\SettingController;
use Illuminate\Support\Facades\Route;

Route::post('/login', [AuthController::class, 'login']);
Route::post('/change-password', [AuthController::class, 'changePassword']);

Route::get('/products', [ProductController::class, 'index']);
Route::post('/products', [ProductController::class, 'store']);
Route::patch('/products/{product}', [ProductController::class, 'update']);
Route::delete('/products/{product}', [ProductController::class, 'destroy']);
Route::apiResource('categories', CategoryController::class)->only(['index', 'store', 'update', 'destroy']);
Route::apiResource('orders', OrderController::class)->only(['index', 'show', 'store']);
Route::get('/order-status/{order:order_code}', [OrderController::class, 'status']);
Route::patch('/orders/{order}/advance', [OrderController::class, 'advance']);
Route::patch('/orders/{order}/payment', [OrderController::class, 'payment']);
Route::patch('/orders/{order}/demo-payment', [OrderController::class, 'demoPayment']);
Route::get('/orders/{order}/qris', [QrisController::class, 'show']);
Route::get('/settings/qris', [SettingController::class, 'qris']);
Route::patch('/settings/qris', [SettingController::class, 'updateQris']);
Route::get('/tables', [TableController::class, 'index']);
Route::post('/tables', [TableController::class, 'store']);
Route::post('/tables/{table}/regenerate', [TableController::class, 'regenerate']);
