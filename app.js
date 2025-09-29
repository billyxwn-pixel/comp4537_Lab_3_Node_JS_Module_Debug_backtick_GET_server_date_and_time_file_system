const math = require('./math');

console.log(`Billy: The sum is ${math.add(10, 20)}`);
console.log(`Billy: The difference is ${math.subtract(10, 20)}`);

// let http = require('http');
// http.createServer(function (request, response) {
//     response.writeHead(200, {'Content-type' : 'text/plain'});
//     response.write("Response's coming from server ... \n");
//     response.end();
// }
// ).listen(8081);
// console.log('listening ...');