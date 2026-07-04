import { createServer } from "http";
import { addData, getData } from "./file.js";

const PORT = 3000

createServer(async(req, res) => {
    try {
        res.setHeader('Content-Type', 'application/json');
        const products = await getData();

        if (req.method === 'GET' && req.url === '/products') {       
            return res.writeHead(200).end(JSON.stringify(products))
        }

        else if (req.method === 'POST' && req.url === '/products') {
            let body = '';
            req.on('data', (el) => {
                body += el;
            }); 

            req.on('end', async() => {
                const newProduct = {
                    id: products ? products.at(-1)?.id + 1 : 1,
                    ...JSON.parse(body)
                };
                products.push(newProduct);
                await addData(products);
                return res.writeHead(201).end(JSON.stringify(newProduct))
            })
        }

        else if (req.method === 'PUT' && req.url.startsWith('/products')){
            const id = Number(req.url.split('/')[2]);
            const index = products.findIndex(el => el.id === id)
            if (index === -1) {
                return res.writeHead(404).end(JSON.stringify({
                    message: 'Product not found'
                }))
            }
            let body = '';
            req.on('data', (el) => {
                body += el;
            })

            req.on('end',async () => {
                products[index] = { id, ...JSON.parse(body)}
                await addData(products);
                return res.writeHead(200).end(JSON.stringify(products[index]))
            })
        }  

        else if (req.method === "DELETE" && req.url.startsWith('/products')) {
            const id = Number(req.url.split('/')[2]);
            const index = products.findIndex(el => el.id === id)
            if (index === -1) {
                return res.writeHead(404).end(JSON.stringify({
                    message: 'Product not found'
                }))
            }
            products.splice(index,1);
            await addData(products);
            return res.writeHead(200).end(JSON.stringify({
                message: 'Product deleted'
            }))
        }

        else {
            return res.writeHead(404).end(JSON.stringify({
                message: 'Page not found'
            }));
        }

    } catch (error) {
        console.log(error)
        return res.end(JSON.stringify({
            message: error.message
        }))
    }

}).listen(PORT, () => console.log('Server running on port', PORT))