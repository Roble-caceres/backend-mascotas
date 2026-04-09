import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

import { leerMascotas, crearMascota, borrarMascota, actualizarMascota,buscarUsuario } from "./db.js";

async function verificar(peticion, respuesta, siguiente) {

    if (!peticion.headers.authorization) {
        return respuesta.sendStatus(403);
    }

    let [, token] = peticion.headers.authorization.split(" ");

    try {

        let datos = await jwt.verify(token, process.env.SECRET);

        peticion.usuario = datos.id;

        siguiente();

    } catch (e) {
        respuesta.sendStatus(403);
    }
}

const servidor = express();

servidor.use(cors());

servidor.use(express.json());

servidor.post("/login", async (peticion, respuesta) => {
    let { usuario, password } = peticion.body;

    if (!usuario || !usuario.trim() || !password || !password.trim()) {
        return respuesta.sendStatus(403);
    }

    try {
        let posibleUsuario = await buscarUsuario(usuario);

        if (!posibleUsuario) {
            return respuesta.sendStatus(403);
        }

        let coincide = await bcrypt.compare(password, posibleUsuario.password);

        if (!coincide) {
            return respuesta.sendStatus(401);
        }

        let token = jwt.sign({ id: posibleUsuario._id }, process.env.SECRET);

        respuesta.json({ token });

    } catch (e) {
        respuesta.status(500);
        respuesta.json({ error: "error en el servidor" });
    }
});
servidor.use(verificar);
 

//primera ruta: obtener mascotas
servidor.get("/mascotas", async (peticion, respuesta) => {

    try {
        let mascotas = await leerMascotas(peticion.usuario);

        respuesta.json(mascotas);

    } catch(e) {
        respuesta.status(500);
        respuesta.json({ error: "error en la base de datos" });
    }   
});


//segunda ruta: crear mascota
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

        // CREAR
        let id = await crearMascota({ nombre, tipo, edad, usuario });

        respuesta.json({ id });

    } catch(e) {
        respuesta.status(500);
        respuesta.json({ error: "error en la base de datos" });
    }  
});


//tercera ruta: borrar mascota
servidor.delete("/borrar/:id", async (peticion, respuesta, siguiente) => {

    // VALIDACIONES
    if (!peticion.params.id) {
        return respuesta.status(400).json({ error: "id requerido" });
    }
    
    try {

        let cantidad = await borrarMascota(peticion.params.id, peticion.usuario);

        if (cantidad) {
            return respuesta.sendStatus(204);
        }

        siguiente();

    } catch (e) {
        respuesta.status(500);
        respuesta.json({ error: "error en el servidor" });
    }
});


//cuarta ruta: actualizar mascota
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


//error en la petición
servidor.use((error, peticion, respuesta, siguiente) => {
    respuesta.status(400);
    respuesta.json({ error: "error en la petición" });
});


//ruta no encontrada
servidor.use((peticion, respuesta) => {
    respuesta.status(404);
    respuesta.json({ error: "recurso no encontrado" });
});


servidor.listen(process.env.PORT || 3000);