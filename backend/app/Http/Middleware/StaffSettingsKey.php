<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class StaffSettingsKey
{
    public function handle(Request $request, Closure $next): Response
    {
        $configured = (string) env('STAFF_SETTINGS_KEY', '');
        $provided = (string) $request->header('X-Staff-Settings-Key', '');
        if ($configured === '' || $provided === '' || !hash_equals($configured, $provided)) {
            return response()->json(['message' => 'Kode pengaturan staff tidak valid.'], 401);
        }
        return $next($request);
    }
}
