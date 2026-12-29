<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class DiningTable extends Model { protected $table = 'tables'; protected $fillable = ['table_number', 'qr_code', 'is_active']; protected $casts = ['is_active' => 'boolean']; }

