import dotenv from "dotenv";
dotenv.config();

import { MongoClient, ObjectId } from "mongodb";

// Cargar las variables de entorno desde el archivo .env
const urlMongo = process.env.MONGO_URL;

// Función para conectarnos a la base de datos
function conectar() {
  return MongoClient.connect(urlMongo);
}
//Busca un usuario por su nombre en la base de datos 
export function buscarUsuario(nombreUsuario) {
    return new Promise((ok, ko) => {

        let conexion = null;

        conectar()
        .then(objConexion => {

            conexion = objConexion;

            //Accedenos a la colección "usuarios" de la base de datos "Mascotas"
            let coleccion = conexion.db("Mascotas").collection("usuarios");

            //Buscamos un usuario que tenga el mismo nombre
            return coleccion.findOne({ usuario: nombreUsuario });
        })
        .then(usuario => {
            ok(usuario);
        })
        .catch(() => ko({ error: "error en la base de datos" }))
        .finally(() => {
            // Cerramos la conexión siempre, tanto si hubo error como si no
            if (conexion) conexion.close();
        });
    });
}

//Obtiene todas las mascotas que ertenecen a un usuario
export function leerMascotas(idUsuario) {
  return new Promise((ok, ko) => {

    let conexion = null;
     
    conectar()
      .then(objConexion => {
        
        conexion = objConexion;

        //Accedenos a la colección "mascotas" 
        let coleccion = conexion.db("Mascotas").collection("mascotas");

        //Buscamos todas las mascotas que tengan el mismo idUsuario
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

// Crea una nueva mascota en la base de datos
export function crearMascota(mascota) {
  return new Promise((ok, ko) => {

    let conexion = null;

    conectar()
      .then(objConexion => {

        conexion = objConexion;

        let coleccion = conexion.db("Mascotas").collection("mascotas");

        // Insertamos la nueva mascota 
        return coleccion.insertOne(mascota);
      })
      .then(({ insertedId }) => {
        // Devolvemos el id generado 
        ok(insertedId);
      })
      .catch(() => ko({ error: "error en la base de datos" }))
      .finally(() => {
        if (conexion) conexion.close();
      });

  });
}

// Borra una mascota por su id (solo si pertenece al usuario)
export function borrarMascota(id, idUsuario) {
  return new Promise((ok, ko) => {

    let conexion = null;

    conectar()
      .then(objConexion => {

        conexion = objConexion;

        let coleccion = conexion.db("Mascotas").collection("mascotas");

        // Borramos la mascota que tenga el mismo id y el mismo idUsuario
        return coleccion.deleteOne({ _id: new ObjectId(id),usuario: idUsuario });
      })
      .then(({ deletedCount })=> {  
        // Devolvemos el número de documentos borrados
        ok(deletedCount);
      })
      .catch(() => ko({ error: "error en la base de datos" }))
      .finally(() => {
        if (conexion) conexion.close();
      });

  });
}

// Actualiza una mascota por su id (solo si pertenece al usuario)
export function actualizarMascota(id, datos, idUsuario) {
  return new Promise((ok, ko) => {

    let conexion = null;

    conectar()
      .then(objConexion => {

        conexion = objConexion;

        let coleccion = conexion.db("Mascotas").collection("mascotas");

        // Actualizamos la mascota que tenga el mismo id y el mismo idUsuario con los nuevos datos
        return coleccion.updateOne({ _id: new ObjectId(id), usuario: idUsuario},{ $set: datos });
      })
      .then(({ modifiedCount, matchedCount }) => {
        // Devolvemos si se encontró la mascota y si se modificó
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