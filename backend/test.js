const http = require("http");

const server = http.createServer((req, res) => {
  res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("test server çalışıyor");
});

server.listen(5001, () => {
  console.log("Test server çalışıyor: http://localhost:5001");
});