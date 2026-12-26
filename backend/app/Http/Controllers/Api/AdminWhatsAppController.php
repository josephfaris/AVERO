<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\EvolutionWhatsAppService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminWhatsAppController extends Controller
{
    public function status(EvolutionWhatsAppService $whatsApp): JsonResponse
    {
        $state = $whatsApp->getConnectionState();

        return response()->json([
            ...$state,
            'auto_enabled' => $whatsApp->isAutoEnabled(),
            'notify_admin' => $whatsApp->shouldNotifyAdmin(),
            'message_lang' => $whatsApp->messageLang(),
        ]);
    }

    public function connect(EvolutionWhatsAppService $whatsApp): JsonResponse
    {
        $result = $whatsApp->getConnectQr();

        return response()->json($result, $result['ok'] ? 200 : 422);
    }

    public function logout(EvolutionWhatsAppService $whatsApp): JsonResponse
    {
        $result = $whatsApp->logoutInstance();

        return response()->json($result, $result['ok'] ? 200 : 422);
    }

    public function sendTest(Request $request, EvolutionWhatsAppService $whatsApp): JsonResponse
    {
        $validated = $request->validate([
            'phone' => ['required', 'string', 'max:30'],
            'message' => ['nullable', 'string', 'max:500'],
        ]);

        $text = trim((string) ($validated['message'] ?? '')) ?: '✅ Test message from Avero WhatsApp automation (Evolution API).';
        $result = $whatsApp->sendText($validated['phone'], $text);

        return response()->json($result, $result['ok'] ? 200 : 422);
    }
}
