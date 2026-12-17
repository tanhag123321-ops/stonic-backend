const http = require("node:http");
const PORT = process.env.PORT || 3000;
const GROQ_API_KEY = process.env.GROQ_API_KEY;
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || "*";
function send(res, status, data) {
  res.writeHead(status, {"Content-Type":"application/json; charset=utf-8","Access-Control-Allow-Origin":ALLOWED_ORIGIN,"Access-Control-Allow-Methods":"GET, POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type"});
  res.end(JSON.stringify(data));
}
const server = http.createServer(async (req,res) => {
  if (req.method === "OPTIONS") { res.writeHead(204,{"Access-Control-Allow-Origin":ALLOWED_ORIGIN,"Access-Control-Allow-Methods":"GET, POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type"}); return res.end(); }
  if (req.method === "GET" && req.url === "/") return send(res,200,{status:"ok",app:"Stonic AI backend"});
  if (req.method !== "POST" || req.url !== "/chat") return send(res,404,{error:"Not found"});
  if (!GROQ_API_KEY) return send(res,500,{error:"Server is missing GROQ_API_KEY configuration."});
  let raw="";
  req.on("data",chunk=>{ raw+=chunk; if(raw.length>20000) req.destroy(); });
  req.on("end",async()=>{
    try {
      const body=JSON.parse(raw||"{}");
      const message=typeof body.message==="string"?body.message.trim():"";
      if(!message||message.length>4000) return send(res,400,{error:"Please provide a message (up to 4000 characters)."});
      const response=await fetch("https://api.groq.com/openai/v1/chat/completions",{method:"POST",headers:{"Authorization":`Bearer ${GROQ_API_KEY}`,"Content-Type":"application/json"},body:JSON.stringify({model:"llama-3.3-70b-versatile",messages:[{role:"system",content:"You are Stonic, a friendly, thoughtful AI companion. Be helpful, warm, and honest."},{role:"user",content:message}],temperature:0.7,max_tokens:700})});
      const result=await response.json();
      if(!response.ok){console.error("Groq API error:",response.status,result);return send(res,502,{error:"The AI service could not complete that request. Check your Groq account and API limits."});}
      const reply=result.choices?.[0]?.message?.content;
      if(!reply)return send(res,502,{error:"The AI service returned an empty reply."});
      return send(res,200,{reply});
    } catch(err){console.error("Request error:",err.message);return send(res,400,{error:"Invalid request or connection problem."});}
  });
});
server.listen(PORT,()=>console.log(`Stonic backend listening on ${PORT}`));
