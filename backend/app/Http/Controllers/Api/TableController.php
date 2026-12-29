<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\DiningTable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class TableController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(['data' => DiningTable::query()->orderBy('table_number')->get()]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate(['table_number' => 'required|string|max:20|unique:tables,table_number']);
        $table = DiningTable::create([...$data, 'qr_code' => $this->url($data['table_number'])]);
        return response()->json(['data' => $table], 201);
    }

    public function regenerate(DiningTable $table): JsonResponse
    {
        $table->update(['qr_code' => $this->url($table->table_number)]);
        return response()->json(['data' => $table->refresh()]);
    }

    private function url(string $number): string
    {
        return rtrim(config('app.frontend_url', env('FRONTEND_URL', 'http://localhost:3000')), '/') . '/order?source=qr&table=' . urlencode($number) . '&key=' . Str::lower(Str::random(10));
    }
}

