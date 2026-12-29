<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('categories', function (Blueprint $table) {
            $table->id(); $table->string('name'); $table->text('description')->nullable(); $table->timestamps();
        });
        Schema::create('tables', function (Blueprint $table) {
            $table->id(); $table->string('table_number')->unique(); $table->string('qr_code')->unique(); $table->boolean('is_active')->default(true); $table->timestamps();
        });
        Schema::create('products', function (Blueprint $table) {
            $table->id(); $table->foreignId('category_id')->nullable()->constrained()->nullOnDelete(); $table->string('name'); $table->text('description')->nullable(); $table->unsignedInteger('price'); $table->string('image')->nullable(); $table->boolean('is_available')->default(true); $table->timestamps();
        });
        Schema::create('orders', function (Blueprint $table) {
            $table->id(); $table->foreignId('table_id')->constrained('tables'); $table->foreignId('cashier_id')->nullable()->constrained('users')->nullOnDelete(); $table->string('order_code')->unique(); $table->unsignedInteger('total_price'); $table->string('status')->default('new'); $table->text('customer_note')->nullable(); $table->timestamps();
        });
        Schema::create('order_details', function (Blueprint $table) {
            $table->id(); $table->foreignId('order_id')->constrained()->cascadeOnDelete(); $table->foreignId('product_id')->constrained()->restrictOnDelete(); $table->unsignedInteger('quantity'); $table->unsignedInteger('price'); $table->unsignedInteger('subtotal'); $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('order_details'); Schema::dropIfExists('orders'); Schema::dropIfExists('products'); Schema::dropIfExists('tables'); Schema::dropIfExists('categories');
    }
};

