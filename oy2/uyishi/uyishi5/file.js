import { join } from "node:path";
import { readFile,writeFile } from "fs/promises";
const filePath = join(process.cwd(), 'product.json');

export async function getData() {
    try {
        const data = await readFile(filePath, 'utf-8');
        return data ? JSON.parse(data): [];
    } catch (error) {
        console.log('Error on get data:', error)
    } 
}

export async function addData(data) {
    try {  
        await writeFile(filePath, JSON.stringify(data, null, 2))
    } catch (error){
        console.log('Error on add data:',error)
    }
}