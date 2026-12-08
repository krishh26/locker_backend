"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendDataToUser = exports.initSocket = void 0;
const ws_1 = __importDefault(require("ws"));
const url_1 = __importDefault(require("url"));
const userClientMap = new Map();
function getClientIdFromUrl(requestUrl) {
    const parsedUrl = url_1.default.parse(requestUrl, true);
    return parsedUrl.query && parsedUrl.query.id ? parsedUrl.query.id : null;
}
function removeClientFromMap(clientId, client) {
    const clients = userClientMap.get(clientId);
    if (clients) {
        const updatedClients = clients.filter(c => c !== client);
        if (updatedClients.length > 0) {
            userClientMap.set(clientId, updatedClients);
        }
        else {
            userClientMap.delete(clientId);
        }
    }
}
function connection(client, req) {
    console.log("Client Connected");
    const clientId = getClientIdFromUrl(req.url);
    if (!clientId) {
        client.close();
        return;
    }
    if (userClientMap.get(clientId)) {
        userClientMap.set(clientId, [...userClientMap.get(clientId), client]);
    }
    else {
        userClientMap.set(clientId, [client]);
    }
    console.log(clientId);
    client.on('close', () => {
        removeClientFromMap(clientId, client);
        console.log('Client disconnected');
    });
}
function initSocket(server) {
    const wss = new ws_1.default.Server({ server });
    wss.on('connection', connection);
    setInterval(() => {
        wss.clients.forEach(client => {
            if (client.readyState === ws_1.default.OPEN) {
                client.send(JSON.stringify({ data: "", domain: "" }));
            }
        });
    }, 25000);
}
exports.initSocket = initSocket;
function sendDataToUser(userIds, data) {
    console.log(userIds);
    userIds.forEach(userId => {
        if (userId) {
            userClientMap.get(userId.toString())?.forEach(client => {
                if (client.readyState === ws_1.default.OPEN) {
                    client.send(JSON.stringify(data));
                }
            });
        }
    });
}
exports.sendDataToUser = sendDataToUser;
//# sourceMappingURL=socket.js.map