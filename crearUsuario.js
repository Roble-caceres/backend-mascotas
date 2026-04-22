import { MongoClient } from "mongodb";
import bcrypt from "bcrypt";
import dotenv from "dotenv";

// Cargar las variables de entorno desde el archivo .env
dotenv.config();

// Función para crear un nuevo usuario en la base de datos
async function crearUsuario() {

    // Nos conectamos a MongoDB usando la URL de .env
    let conexion = await MongoClient.connect(process.env.MONGO_URL);

    //Accedenos a la base de datos "Mascotas" y a la colección "usuarios"
    let coleccion = conexion.db("Mascotas").collection("usuarios");

    //Datos del usuario que voy a crear 
    let usuario = "carlos";
    let password = "5678";

    // Encriptamos la contraseña para no guardarla en texto plano
    let hash = await bcrypt.hash(password, 10);

    // Insertamos el nuevo usuario con la contraseña encriptada 
    await coleccion.insertOne({
        usuario,
        password: hash
    });

    console.log("Usuario creado bien");
    
    // Cerramos la conexión a la base de datos
    conexion.close();
}
// Ejecutamos la función 
crearUsuario();