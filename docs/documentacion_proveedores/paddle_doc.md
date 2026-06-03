# Paddle Agent Setup Guide - Documentación Oficial Verificada

## 🔐 Authentication & Security (OFICIALMENTE VERIFICADO)

### API Authentication (Confirmado)
Paddle ofrece dos tipos de credenciales de autenticación:

**API Keys (Server-side)**
- Formato: `pdl_sdbx_apikey_XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX` (69 caracteres)
- Prefijo: `pdl_` + `apikey_` + `sdbx_` (sandbox) o `live_` (production)
- Uso: Backend operations, full access limitado por permisos
- Header: `Authorization: Bearer {api_key}`
- Localización: Developer tools > Authentication

**Client-side Tokens**  
- Uso: Frontend con Paddle.js únicamente
- Limitaciones: Solo checkout, price preview, transaction preview
- Seguro para publicar en código cliente

### Testing Authentication
Para probar autenticación, enviar request a `/event-types` endpoint:
```bash
curl https://api.paddle.com/event-types -H "Authorization: Bearer {api_key}"
```
Respuesta exitosa incluye `data` array y `meta` object.

### Webhook Security (Verificado)
Paddle genera signatures usando HMAC con SHA256 y secret key. Se debe computar HMAC del signed payload usando algoritmo SHA256 con el secret key de notification destination.

**Proceso de Verificación:**
1. Obtener header `Paddle-Signature` 
2. Extraer timestamp (ts) y signature (h1)
3. Construir signed payload: `{timestamp}:{raw_body}`
4. Hash con HMAC-SHA256 usando secret key
5. Comparar signatures

## 📊 Subscription Management (OFICIALMENTE CONFIRMADO)

### Subscription Entity Overview
Subscriptions describen relación de billing recurrente con customer. Contienen información sobre:
- Quién es el customer
- A qué precios está suscrito el customer
- Con qué frecuencia se renueva subscription
- Detalles sobre trial periods
- Cambios programados próximos

### Subscription Creation & Deletion
**NO puedes crear subscription directamente.** Paddle automatically creates subscriptions cuando customers pagan por recurring items usando checkout o cuando creas y emites invoice usando manually-collected transaction.

Subscriptions describen ongoing financial relationship con customer, por lo que **NO pueden ser deleted**. Usa cancel subscription operation.

### Scheduled Changes & Proration
Scheduled change es cambio que va a ocurrir automáticamente cuando subscription next bills. Paddle crea scheduled change automáticamente cuando cancelas, pausas, o actualizas item en subscription.

Proration es cómo Paddle calcula qué debe ser billed al customer, basado en cambios hechos en current billing cycle. Al actualizar subscription items, debes incluir campo `proration_billing_mode`.

### Customer Portal URLs
Subscriptions retornan authenticated links al customer portal en objeto `management_urls`. Links autenticados solo se retornan cuando API key tiene Customer portal session (Write) permission.

## 🔔 Webhooks & Notifications (VERIFICADO)

### Webhook Overview
Webhooks te permiten obtener notificaciones cuando ocurren cosas en Paddle. También se llaman notifications. Cuando ocurre subscribed event, Paddle envía notification a webhook endpoint que especificas. Puedes usar notifications para mantener tu app in sync con Paddle.

### Provisioning & Fulfillment
Puedes usar webhooks en Paddle para notificar tu app cuando ocurre event que significa que necesitas cambiar customer access. Al integrar con Paddle, debes almacenar algunos Paddle data en tu propia database para mantener tu app in sync con cambios que ocurren a customer subscriptions.

## 🛠️ Frontend Integration (PADDLE.JS)

### Paddle.js Setup Básico
```javascript
// Include Paddle.js
<script src="https://cdn.paddle.com/paddle/v2/paddle.js"></script>

// Initialize
Paddle.Environment.set("sandbox"); // o "production"  
Paddle.Initialize({ token: "client_side_token" });
```

### Checkout Integration
```javascript
// Abrir checkout
Paddle.Checkout.open({
  items: [
    { priceId: 'pri_01gm81eqze2vmmvhpjg13bfeqg', quantity: 1 }
  ]
});

// Price preview
Paddle.PricePreview({
  items: [
    { priceId: 'pri_01gm81eqze2vmmvhpjg13bfeqg', quantity: 1 }
  ],
  customerIpAddress: '8.29.228.32' // para localización
});
```

## 📋 Setup Checklist Oficial (CONFIRMADO)

### Accounts & Verification
1. **Sandbox Account**: Para testing y evaluation
2. **Live Account**: Para selling real customers
3. **Domain Verification**: Approval de dominios donde usas Paddle Checkout
4. **Business Verification**: Verificación automática business info
5. **Identity Verification**: Para owners >25% company

### Configuration Inicial
1. **API Keys**: Crear en Developer tools > Authentication  
2. **Default Payment Link**: Página que incluya Paddle.js
3. **Payment Methods**: Configurar en Checkout > Checkout settings
4. **Sales Tax Settings**: Inclusive/exclusive tax
5. **Balance Currency**: En Business account > Currencies

### Product Catalog
1. **Products & Prices**: Catalog > Products
2. **Discounts**: Catalog > Discounts  
3. **Taxable Categories**: Request approval si necesitas más que Standard Digital Goods

### Integration & Testing
1. **Frontend Integration**: Paddle.js + Paddle Checkout
2. **Webhook Setup**: Developer tools > Notifications
3. **Subscription Workflows**: Handle lifecycle events
4. **Testing**: Usar test card `4242424242424242`

## ⚠️ LIMITACIONES DE DOCUMENTACIÓN ENCONTRADAS

### No Está Completamente Documentado:
- **Rate Limits API**: Límites específicos por endpoint
- **Batch Operations**: APIs para operaciones bulk
- **Advanced Error Handling**: Lista completa de códigos error
- **Custom Styling**: Límites exactos personalización checkout
- **Enterprise Features**: Contratos custom, billing personalizado
- **Advanced Analytics**: APIs métricas detalladas

### SDKs Oficiales Confirmados:
- **Go SDK**: @PaddleHQ/paddle-go-sdk (verificado en GitHub)
- **JavaScript/Node**: No hay SDK oficial server-side confirmado, usar API REST

### Para Información Faltante:
- **Developer Support**: developer.paddle.com
- **API Documentation**: Oficial en developer.paddle.com/api-reference
- **Community**: Stack Overflow con tag paddle

## ✅ INFORMACIÓN OFICIALMENTE CONFIRMADA

- ✅ Authentication con API keys y client tokens (formato y proceso)
- ✅ Webhook signature verification (proceso completo HMAC-SHA256)  
- ✅ Subscription lifecycle (no direct creation, automatic via checkout)
- ✅ Paddle.js integration (checkout, price preview)
- ✅ Setup checklist completo (verification, configuration)
- ✅ Testing con sandbox environment y test cards
- ✅ Proration y scheduled changes functionality
- ✅ Customer portal integration con management URLs

## 🔧 Próximos Pasos Recomendados

1. **Implementar autenticación** siguiendo formato oficial de API keys
2. **Setup webhook signature verification** para seguridad
3. **Crear productos/prices** en sandbox para testing
4. **Integrar Paddle.js** en frontend siguiendo ejemplos oficiales
5. **Testear subscription lifecycle** completo antes de go-live
6. **Para dudas específicas**, consultar directamente documentación oficial en developer.paddle.com