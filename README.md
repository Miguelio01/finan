# FinanzSync 💳

Plataforma colaborativa de gestión financiera y liquidación de deudas en pareja y hogares, con proyección inteligente (Bola de Nieve & Avalancha) y sincronización en tiempo real de pagos contactless (Apple Pay & Google Pay).

Diseñado con el sistema **Aura Finance** en el MCP de **Stitch** (`projects/7603569818511326358`).

---

## 🏗️ Arquitectura del Proyecto

```text
finanzsync/
├── backend/                  # Servidor en Go (Golang) + Fiber v2 + WebSockets
│   ├── cmd/api/main.go       # Entrypoint del servidor HTTP y WebSocket
│   ├── internal/
│   │   ├── domain/           # Entidades (User, Household, Debt, Subscription, WalletSync)
│   │   ├── engine/           # Motor de proyección (Snowball vs Avalanche, Compound Interest, Split)
│   │   ├── handler/          # Controladores REST y Hub WebSocket de difusión en vivo
│   │   └── store/            # Almacenamiento en memoria precargado (PostgreSQL ready)
│   ├── go.mod
│   └── go.sum
└── frontend/                 # Aplicación multiplataforma (Expo React Native + Expo Web)
    ├── src/
    │   ├── components/       # Header (toggle Hogar/Individual), BottomNav (4 tabs)
    │   ├── screens/          # Dashboard, DebtSimulator, Subscriptions, WalletSync
    │   ├── services/         # Cliente API HTTP + Canal WebSocket en tiempo real
    │   ├── theme/            # Paleta Aura Finance (Esmeralda #10B981, Índigo #6366F1)
    │   └── types/            # Tipos de datos en TypeScript
    ├── App.tsx               # Contenedor principal con escucha de eventos WebSocket
    └── package.json
```

---

## 🚀 Cómo Ejecutar el Proyecto

### 1. Iniciar el Backend en Go (Puerto 8080)
```powershell
cd C:\Proyectos\finanzsync\backend
go run ./cmd/api
```
El servidor arrancará en: `http://localhost:8080` (con endpoints REST en `/api/v1` y WebSocket en `/ws`).

Para ejecutar las pruebas unitarias del motor de amortización:
```powershell
go test -v ./...
```

---

### 2. Iniciar el Frontend (Web & Mobile)
```powershell
cd C:\Proyectos\finanzsync\frontend
bun run web
# O alternativamente:
# npx expo start --web
```
Se abrirá automáticamente en tu navegador web en `http://localhost:8081`.

Para abrirlo en tu teléfono celular físico:
- Abre la app **Expo Go** (disponible en App Store y Google Play).
- Escanea el código QR que muestra la terminal.

---

## 📱 Sincronización Real con Apple Pay y Google Pay

### ¿Cómo funciona técnicamente?

1. **Apple Pay (iOS 17+)**:
   - Se configura una automatización en la app **Atajos de Apple**:
     * Activador: *«Al realizar una transacción con Apple Pay»*.
     * Acción: *«Obtener contenido de URL»* (HTTP `POST` a `http://<tu-ip>:8080/api/v1/sync/apple-wallet-webhook`).
   - El atajo captura automáticamente el comercio y el importe y lo envía en menos de 1 segundo al backend en Go.

2. **Google Pay (Android)**:
   - Se utiliza el servicio nativo `NotificationListenerService` para capturar la notificación push emitida por Google Wallet / BBVA al pagar en el datáfono.
   - Envía el payload a `POST /api/v1/sync/google-wallet-webhook`.

3. **Prueba Interactiva en Vivo**:
   - En la pestaña **Sync Pagos** del frontend, dispones de botones de simulación instantánea:
     * *Simular Apple Pay ($94.20)*
     * *Simular Google Pay ($38.50)*
     * *Abono a Deuda ($200.00)*
   - Al presionarlos, se dispara el webhook real al backend en Go, se emite un broadcast vía WebSockets y el Dashboard y las proyecciones de amortización se actualizan en vivo en ambas pantallas.

---

## 🎨 Pantallas Diseñadas en Stitch

| Pantalla | Enlace al Screenshot |
|---|---|
| **1. Dashboard del Hogar** | [Ver Diseño](https://lh3.googleusercontent.com/aida/AEtjO1VFUmJYWWQm70nS2MxjfSQP0FHVCP94__Z9jHV1zqWXCHIlN75z7dD-Daq-dW9YkDVqU_KoYutTT5EMGcPbdYRL86uU-nIZWp1ThFlD23V88CjIXVOdoYFZijSt7MH4jkU3CXpzv8r79a9LQvoeuxcZikJbjcD7-GcR3zS4wYCYUgzO7Xs-GBmTZ3uJSXf0q3D4fhxwWd58DybxsNxUfZ64Qkkhl4RE7olR-vNS90CZFYM2rbMXLJLv4II) |
| **2. Simulador de Deudas** | [Ver Diseño](https://lh3.googleusercontent.com/aida/AEtjO1Uh1Qm2CNBcqnliGDeOAcpQ5CxoX9sjMHiiGZS8Eg3gIRG-igJNvgiDJA4Ov3lJlq9kQsaygeWeyJZRzpgilT5dvL06Ak1sk9BUmvVTi2ajfY0j37A5RLrAZEhprl_lVaRJCsRlGrnATRQPi68vNnojTDe7v_j4pCmsU0r061DSTRE4Iz6xn_8hEFmj3sizT4LeQXZjHuC20BursnXVPG-DHSL9tJsBvFJJlHqXSszQzXt_6TqX7gStKVw) |
| **3. Suscripciones & Liquidación** | [Ver Diseño](https://lh3.googleusercontent.com/aida/AEtjO1VU-oSdHNFUl2WP2HlzPJycem0v94GCfZgK0F1Dp5b9FHoOMExYmH-sziEViRglqq6tBn0shBV5RGLVlZ-9mEbM_2dUoig09eg4kbWd2izIZdD6vmf1AOgSe0oftiL31buqsEstXYJpPJqHEk_EUrAn4JIfuSeGG_z41tdgzjBMxYm-mPYUPiVaZ4Cc8e6gXBWa2s0gYCbpKF5wMSh_6VV0ib0gdVX2YsM65xYpSrpo7gQ9nk3Dt2l53g) |
| **4. Sincronización Móvil** | [Ver Diseño](https://lh3.googleusercontent.com/aida/AEtjO1XUPEs8SR0TGSTzsnaonmRUNYw-vvdOEMxw4IeeHP5QrIoLPKSqHSvt0AEkBkbjK-Q7rA1Kfv-Elul3n7RCW91ygLF4pjo2JZC1H4U_GMVh4a59ZOgoEmPdh6Z5LDGMWId3w2x0lgEYjogfOBUJqbVaGNA2a_qU9Ew8Xt7J7sdVg0itWd4Z_vjKHUbx1VM6RnyzgrBYo8rz83aVYjt43QR_tvcovqaqTf5A2wJ_VhJzU_-Axi09D9rvmQ) |
