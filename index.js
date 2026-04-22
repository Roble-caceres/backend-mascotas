import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

import { leerMascotas, crearMascota, borrarMascota, actualizarMascota,buscarUsuario } from "./db.js";

// Middleware que verifica el token enviado en la cabecera de autorización
async function verificar(peticion, respuesta, siguiente) {

    // Si no hay token, no permite el acceso
    if (!peticion.headers.authorization) {
        return respuesta.sendStatus(403);
    }
    // Extraemos el token de la cabecera (el formato es "Bearer token")
    let [, token] = peticion.headers.authorization.split(" ");

    try {
        // Verificamos el token con la clave secreta 
        let datos = await jwt.verify(token, process.env.SECRET);

        // Guardamos el id del usuario en la petición
        peticion.usuario = datos.id;

        // Continuamos con la siguiente función/ruta
        siguiente();

    } catch (e) {
        // Si el token no es válido, devolvemos error 
        respuesta.sendStatus(403);
    }
}

const servidor = express();

// Permite peticiones desde otros dominios (necesario para el frontend)
servidor.use(cors());

// Permite recibir datos en formato JSON en el cuerpo de las peticiones
servidor.use(express.json());

// Ruta de login: comprueba el usuario y contraseña, y devuelve un token
servidor.post("/login", async (peticion, respuesta) => {
    let { usuario, password } = peticion.body;

    //Vlidamos que los campos no estén vacíos
    if (!usuario || !usuario.trim() || !password || !password.trim()) {
        return respuesta.sendStatus(403);
    }

    try {
        // Buscamos el usuario por su nombre en la base de datos
        let posibleUsuario = await buscarUsuario(usuario);

        if (!posibleUsuario) {
            return respuesta.sendStatus(403);
        }
        // Comparamos la contraseña enviada con la contraseña encriptada de la base de datos
        let coincide = await bcrypt.compare(password, posibleUsuario.password);

        if (!coincide) {
            return respuesta.sendStatus(401);
        }
        // Si el usuario existe y la contraseña coincide, generamos un token con el id del usuario
        let token = jwt.sign({ id: posibleUsuario._id }, process.env.SECRET);

        // Devolvemos el token al cliente
        respuesta.json({ token });

    } catch (e) {
        respuesta.status(500);
        respuesta.json({ error: "error en el servidor" });
    }
});
// Middleware que se ejecuta en todas las rutas siguientes para verificar el token
servidor.use(verificar);
 
//Ruta para obtener todas las mascotas del usuario autenticado
servidor.get("/mascotas", async (peticion, respuesta) => {

    try {
        let mascotas = await leerMascotas(peticion.usuario);

        respuesta.json(mascotas);

    } catch(e) {
        respuesta.status(500);
        respuesta.json({ error: "error en la base de datos" });
    }   
});


// Ruta para crear una nueva mascota para el usuario autenticado
servidor.post("/nuevo", async (peticion, respuesta) => {

    try {
        let { nombre, tipo, edad } = peticion.body;
        let usuario = peticion.usuario;

        // VALIDACIONES
        if (!nombre || !nombre.trim()) {
            return respuesta.status(400).json({ error: "nombre obligatorio" });
        }

        if (!tipo || !tipo.trim()) {
            return respuesta.status(400).json({ error: "tipo obligatorio" });
        }

        if (edad === undefined || isNaN(edad)) {
            return respuesta.status(400).json({ error: "edad debe ser número" });
        }

        // Creamos la nueva mascota en la base de datos y obtenemos su id generado
        let id = await crearMascota({ nombre, tipo, edad, usuario });

        respuesta.json({ id });

    } catch(e) {
        respuesta.status(500);
        respuesta.json({ error: "error en la base de datos" });
    }  
});


// Ruta para borrar una mascota por su id (solo si pertenece al usuario autenticado)
servidor.delete("/borrar/:id", async (peticion, respuesta, siguiente) => {

    // VALIDACIÓN: el id es obligatorio
    if (!peticion.params.id) {
        return respuesta.status(400).json({ error: "id requerido" });
    }
    
    try {

        let cantidad = await borrarMascota(peticion.params.id, peticion.usuario);

        // Si se borró una mascota, devolvemos status 204 (sin contenido)
        if (cantidad) {
            return respuesta.sendStatus(204);
        }

        siguiente();

    } catch (e) {
        respuesta.status(500);
        respuesta.json({ error: "error en el servidor" });
    }
});


// Ruta para actualizar una mascota por su id (solo si pertenece al usuario autenticado)
servidor.patch("/actualizar/:id", async (peticion, respuesta, siguiente) => {

    try {

        let datos = peticion.body;

        // VALIDACIONES
        if (datos.nombre !== undefined && !datos.nombre.trim()) {//
            return respuesta.status(400).json({ error: "nombre no válido" });
        }

        if (datos.tipo !== undefined && !datos.tipo.trim()) {
            return respuesta.status(400).json({ error: "tipo no válido" });
        }

        if (datos.edad !== undefined && isNaN(datos.edad)) {
            return respuesta.status(400).json({ error: "edad debe ser número" });
        }
        // Actualizamos la mascota en la base de datos y obtenemos si se encontró y si se modificó
        let { existe, cambio } = await actualizarMascota(
            peticion.params.id,
            datos,
            peticion.usuario
        );

        if (cambio) {
            return respuesta.sendStatus(204);
        }

        if (existe) {
            return respuesta.json({ info: "no se actualizo el recurso" });
        }

        siguiente();

    } catch (e) {
        respuesta.status(500);
        respuesta.json({ error: "error en el servidor" });
    }
});

// Middleware para manejar errores en las rutas anteriores
servidor.use((error, peticion, respuesta, siguiente) => {
    respuesta.status(400);
    respuesta.json({ error: "error en la petición" });
});

// Middleware para manejar rutas no encontradas
servidor.use((peticion, respuesta) => {
    respuesta.status(404);
    respuesta.json({ error: "recurso no encontrado" });
});

// Iniciamos el servidor en el puerto indicado o en el puerto 3000
servidor.listen(process.env.PORT || 3000);