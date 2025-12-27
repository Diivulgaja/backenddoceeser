const express = require('express');
const cors = require('cors');
const app = express();

// Permite que o frontend (localhost:5173) chame este servidor
app.use(cors());
app.use(express.json());

// ⚠️ SUA CHAVE DE PRODUÇÃO
const ABACATE_API_KEY = "abc_prod_UjhbqsQL1PSR3TEbsJWWQy4n";

app.post('/create-payment', async (req, res) => {
  try {
    const { products, customer, returnUrl } = req.body;

    console.log("💰 Processando pagamento para:", customer.name);
    console.log("📧 Email:", customer.email);
    console.log("📝 CPF:", customer.cpf);

    // Validação básica do servidor (Agora exige Email e CPF)
    if (!customer.email || !customer.cpf) {
      return res.status(400).json({ error: "Email e CPF são obrigatórios para o Pix." });
    }

    // Limpa o CPF (deixa apenas números) para evitar erros na API
    const cleanTaxId = customer.cpf.replace(/\D/g, '');

    const payload = {
      frequency: "ONE_TIME",
      methods: ["PIX"],
      products: products.map((item) => ({
        externalId: String(item.uniqueId || item.id),
        name: item.name,
        description: item.description || "Doce É Ser",
        quantity: item.quantity,
        price: Math.round(item.price * 100) // Centavos
      })),
      returnUrl: returnUrl,
      completionUrl: returnUrl,
      customer: {
        name: customer.name,
        cellphone: customer.phone, // ✅ CORRIGIDO: A API exige 'cellphone'
        email: customer.email,
        taxId: cleanTaxId // ✅ CPF Obrigatório e limpo
      }
    };

    // O servidor chama a API (aqui não tem CORS)
    const response = await fetch("https://api.abacatepay.com/v1/billing/create", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${ABACATE_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("❌ Erro AbacatePay:", data);
      // Retorna o erro detalhado da API para o frontend saber o que houve
      return res.status(400).json({ error: data.error?.message || "Erro na API de Pagamento" });
    }

    console.log("✅ Pix criado com sucesso!");
    return res.json(data);

  } catch (error) {
    console.error("Erro interno:", error);
    return res.status(500).json({ error: "Erro no servidor local" });
  }
});

// Roda na porta 3001
app.listen(3001, () => {
  console.log('🚀 Servidor de Pagamento rodando em http://localhost:3001');
});