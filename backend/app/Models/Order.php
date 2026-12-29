<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class Order extends Model { protected $fillable = ['table_id', 'customer_name', 'cashier_id', 'order_code', 'total_price', 'status', 'payment_method', 'payment_status', 'paid_at', 'customer_note']; protected $casts = ['total_price' => 'integer', 'paid_at' => 'datetime']; public function details() { return $this->hasMany(OrderDetail::class); } }

