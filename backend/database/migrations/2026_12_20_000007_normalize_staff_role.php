<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
    public function up(): void
    {
        DB::table('users')->update(['role' => 'cashier']);
    }

    public function down(): void
    {
        // Staff tetap memakai role cashier setelah rollback agar tidak membuat role ganda.
    }
};
