<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
    public function up(): void
    {
        DB::table('tables')->where('qr_code', 'like', '%/order?table=%')->update([
            'qr_code' => DB::raw("REPLACE(qr_code, '/order?table=', '/order?source=qr&table=')"),
        ]);
    }

    public function down(): void
    {
        DB::table('tables')->where('qr_code', 'like', '%/order?source=qr&table=%')->update([
            'qr_code' => DB::raw("REPLACE(qr_code, '/order?source=qr&table=', '/order?table=')"),
        ]);
    }
};
