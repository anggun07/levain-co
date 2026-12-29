<?php
namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
class AuthController extends Controller {
    public function login(Request $request): JsonResponse
    {
        $credentials = $request->validate(['email' => 'required|email', 'password' => 'required|string']);
        $user = User::where('email', $credentials['email'])->first();
        if (!$user || !Hash::check($credentials['password'], $user->password)) return response()->json(['message' => 'Email atau password salah.'], 422);
        return response()->json(['data' => ['id' => $user->id, 'name' => $user->name, 'email' => $user->email, 'role' => $user->role]]);
    }

    public function changePassword(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'current_password' => ['required', 'string'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);
        $user = User::where('email', $data['email'])->first();
        if (!$user || !Hash::check($data['current_password'], $user->password)) return response()->json(['message' => 'Password lama salah.'], 422);
        $user->update(['password' => Hash::make($data['password'])]);
        return response()->json(['message' => 'Password berhasil diganti. Silakan gunakan password baru saat login berikutnya.']);
    }
}
