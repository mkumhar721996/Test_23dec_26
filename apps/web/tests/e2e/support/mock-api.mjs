import { createServer } from "node:http";

const port = Number(process.env.E2E_API_PORT ?? 3101);

const product = (id, name, description, price, matchedIn) => ({
  id, name, description, price, currency: "INR", matchedIn,
});

const tea = [
  product("p-1", "असम चाय पत्ती 500 ग्राम", "कड़क स्वाद वाली दानेदार चाय", 285, "name"),
  product("p-2", "मसाला चाय मिश्रण", "इलायची और अदरक के साथ, चाय का स्वाद दोगुना", 160, "name"),
  product("p-3", "स्टील का कप सेट", "गरम चाय और कॉफ़ी के लिए 6 कप", 449, "description"),
  product("p-4", "कुल्हड़ चाय कप (12 पीस)", "मिट्टी के पारंपरिक कुल्हड़", 340, "name"),
];

const answer = (q) => {
  if (q === "चाय") return { query: q, total: tea.length, results: tea, suggestions: [] };
  if (q === "चयः") return { query: q, total: 0, results: [], suggestions: ["चाय"] };
  return { query: q, total: 0, results: [], suggestions: [] };
};

createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");
  if (url.pathname !== "/search") {
    res.writeHead(404).end();
    return;
  }
  const q = url.searchParams.get("q") ?? "";
  if (q === "slow") return; // never answers, so the 2 s timeout fires
  if (q === "boom") {
    res.writeHead(500).end();
    return;
  }
  res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(answer(q)));
}).listen(port, "127.0.0.1");
