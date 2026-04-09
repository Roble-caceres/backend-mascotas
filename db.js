import dotenv from "dotenv";
dotenv.config();

import { MongoClient, ObjectId } from "mongodb";

const urlMongo = process.env.MONGO_URL;

function conectar() {
  return MongoClient.connect(urlMongo);
}

export function buscarUsuario(nombreUsuario) {
    return new Promise((ok, ko) => {

        let conexion = null;

        conectar()
        .then(objConexion => {

            conexion = objConexion;

            let coleccion = conexion.db("Mascotas").collection("usuarios");

            return coleccion.findOne({ usuario: nombreUsuario });
        })
        .then(usuario => {
            ok(usuario);
        })
        .catch(() => ko({ error: "error en la base de datos" }))
        .finally(() => {
            if (conexion) conexion.close();
        });
    });
}

export function leerMascotas(idUsuario) {
  return new Promise((ok, ko) => {

    let conexion = null;

    conectar()
      .then(objConexion => {

        conexion = objConexion;

        let coleccion = conexion.db("Mascotas").collection("mascotas");

        return coleccion.find({ usuario: idUsuario }).toArray();
      })
      .then(mascotas => {
        ok(mascotas);
      })
      .catch(() => ko({ error: "error en la base de datos" }))
      .finally(() => {
        if (conexion) conexion.close();
      });

  });
}

export function crearMascota(mascota) {
  return new Promise((ok, ko) => {

    let conexion = null;

    conectar()
      .then(objConexion => {

        conexion = objConexion;

        let coleccion = conexion.db("Mascotas").collection("mascotas");

        return coleccion.insertOne(mascota);
      })
      .then(({ insertedId }) => {
        ok(insertedId);
      })
      .catch(() => ko({ error: "error en la base de datos" }))
      .finally(() => {
        if (conexion) conexion.close();
      });

  });
}
export function borrarMascota(id, idUsuario) {
  return new Promise((ok, ko) => {

    let conexion = null;

    conectar()
      .then(objConexion => {

        conexion = objConexion;

        let coleccion = conexion.db("Mascotas").collection("mascotas");

        return coleccion.deleteOne({ _id: new ObjectId(id),usuario: idUsuario });
      })
      .then(({ deletedCount })=> {  
        ok(deletedCount);
      })
      .catch(() => ko({ error: "error en la base de datos" }))
      .finally(() => {
        if (conexion) conexion.close();
      });

  });
}
export function actualizarMascota(id, datos, idUsuario) {
  return new Promise((ok, ko) => {

    let conexion = null;

    conectar()
      .then(objConexion => {

        conexion = objConexion;

        let coleccion = conexion.db("Mascotas").collection("mascotas");

        return coleccion.updateOne({ _id: new ObjectId(id), usuario: idUsuario},{ $set: datos });
      })
      .then(({ modifiedCount, matchedCount }) => {
        ok({ 
          existe: matchedCount,
          cambio: modifiedCount
        });
      })
      .catch(() => ko({ error: "error en la base de datos" }))
      .finally(() => {
        if (conexion) {
            conexion.close();
        }
      });

  });
}