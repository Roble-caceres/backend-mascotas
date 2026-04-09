import { MongoClient } from "mongodb";
import bcrypt from "bcrypt";
import dotenv from "dotenv";

dotenv.config();

async function crearUsuario() {

    let conexion = await MongoClient.connect(process.env.MONGO_URL);

    let coleccion = conexion.db("Mascotas").collection("usuarios");

    let usuario = "carlos";
    let password = "5678";

    let hash = await bcrypt.hash(password, 10);

    await coleccion.insertOne({
        usuario,
        password: hash
    });

    console.log("Usuario creado bien");

    conexion.close();
}

crearUsuario();