// movieMicroservice.js
const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const connectDB = require('./db');
const Movie = require('./models/movie');
const { v4: uuidv4 } = require('uuid');

// Connexion à MongoDB
connectDB();

// Charger le fichier movie.proto
const movieProtoPath = 'movie.proto';
const movieProtoDefinition = protoLoader.loadSync(movieProtoPath, {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true,
});
const movieProto = grpc.loadPackageDefinition(movieProtoDefinition).movie;

// Implémenter le service movie
const movieService = {
  getMovie: async (call, callback) => {
    try {
      const movie = await Movie.findOne({ id: call.request.movie_id });
      if (!movie) {
        return callback({ code: grpc.status.NOT_FOUND, message: 'Film non trouvé' });
      }
      callback(null, { movie: { id: movie.id, title: movie.title, description: movie.description } });
    } catch (err) {
      callback({ code: grpc.status.INTERNAL, message: err.message });
    }
  },

  searchMovies: async (call, callback) => {
    try {
      const movies = await Movie.find();
      callback(null, {
        movies: movies.map(m => ({ id: m.id, title: m.title, description: m.description }))
      });
    } catch (err) {
      callback({ code: grpc.status.INTERNAL, message: err.message });
    }
  },

  createMovie: async (call, callback) => {
    try {
      const { title, description } = call.request.movie;
      const id = uuidv4();
      const newMovie = new Movie({ id, title, description });
      await newMovie.save();
      callback(null, { movie: { id, title, description } });
    } catch (err) {
      callback({ code: grpc.status.INTERNAL, message: err.message });
    }
  },

  updateMovie: async (call, callback) => {
    try {
      const { id } = call.request;
      const { title, description } = call.request.movie;
      const updateData = {};
      if (title) updateData.title = title;
      if (description) updateData.description = description;

      const movie = await Movie.findOneAndUpdate({ id }, updateData, { new: true });
      if (!movie) {
        return callback({ code: grpc.status.NOT_FOUND, message: 'Film non trouvé' });
      }
      callback(null, { movie: { id: movie.id, title: movie.title, description: movie.description } });
    } catch (err) {
      callback({ code: grpc.status.INTERNAL, message: err.message });
    }
  },

  deleteMovie: async (call, callback) => {
    try {
      const { id } = call.request;
      const movie = await Movie.findOneAndDelete({ id });
      if (!movie) {
        return callback({ code: grpc.status.NOT_FOUND, message: 'Film non trouvé' });
      }
      callback(null, { success: true });
    } catch (err) {
      callback({ code: grpc.status.INTERNAL, message: err.message });
    }
  },
};

// Créer et démarrer le serveur gRPC
const server = new grpc.Server();
server.addService(movieProto.MovieService.service, movieService);
const port = 50000;
server.bindAsync('127.0.0.1:50000', grpc.ServerCredentials.createInsecure(),
  (err, port) => {
    if (err) {
      console.error('Échec de la liaison du serveur:', err);
      return;
    }
    console.log(`Le serveur s'exécute sur le port ${port}`);
  });
console.log(`Microservice de films en cours d'exécution sur le port ${port}`);