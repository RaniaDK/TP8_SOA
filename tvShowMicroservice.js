// tvShowMicroservice.js
const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const connectDB = require('./db');
const TVShow = require('./models/tvShow');
const { v4: uuidv4 } = require('uuid');

// Connexion à MongoDB
connectDB();

// Charger le fichier tvShow.proto
const tvShowProtoPath = 'tvShow.proto';
const tvShowProtoDefinition = protoLoader.loadSync(tvShowProtoPath, {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true,
});
const tvShowProto = grpc.loadPackageDefinition(tvShowProtoDefinition).tvShow;

// Implémenter le service de séries TV
const tvShowService = {
  getTvshow: async (call, callback) => {
    try {
      const tvShow = await TVShow.findOne({ id: call.request.tv_show_id });
      if (!tvShow) {
        return callback({ code: grpc.status.NOT_FOUND, message: 'Série TV non trouvée' });
      }
      callback(null, { tv_show: { id: tvShow.id, title: tvShow.title, description: tvShow.description } });
    } catch (err) {
      callback({ code: grpc.status.INTERNAL, message: err.message });
    }
  },

  searchTvshows: async (call, callback) => {
    try {
      const tvShows = await TVShow.find();
      callback(null, {
        tv_shows: tvShows.map(t => ({ id: t.id, title: t.title, description: t.description }))
      });
    } catch (err) {
      callback({ code: grpc.status.INTERNAL, message: err.message });
    }
  },

  createTVShow: async (call, callback) => {
    try {
      const { title, description } = call.request.tv_show;
      const id = uuidv4();
      const newTVShow = new TVShow({ id, title, description });
      await newTVShow.save();
      callback(null, { tv_show: { id, title, description } });
    } catch (err) {
      callback({ code: grpc.status.INTERNAL, message: err.message });
    }
  },

  updateTVShow: async (call, callback) => {
    try {
      const { id } = call.request;
      const { title, description } = call.request.tv_show;
      const updateData = {};
      if (title) updateData.title = title;
      if (description) updateData.description = description;

      const tvShow = await TVShow.findOneAndUpdate({ id }, updateData, { new: true });
      if (!tvShow) {
        return callback({ code: grpc.status.NOT_FOUND, message: 'Série TV non trouvée' });
      }
      callback(null, { tv_show: { id: tvShow.id, title: tvShow.title, description: tvShow.description } });
    } catch (err) {
      callback({ code: grpc.status.INTERNAL, message: err.message });
    }
  },

  deleteTVShow: async (call, callback) => {
    try {
      const { id } = call.request;
      const tvShow = await TVShow.findOneAndDelete({ id });
      if (!tvShow) {
        return callback({ code: grpc.status.NOT_FOUND, message: 'Série TV non trouvée' });
      }
      callback(null, { success: true });
    } catch (err) {
      callback({ code: grpc.status.INTERNAL, message: err.message });
    }
  },
};

// Créer et démarrer le serveur gRPC
const server = new grpc.Server();
server.addService(tvShowProto.TVShowService.service, tvShowService);
const port = 50052;
server.bindAsync(`0.0.0.0:${port}`, grpc.ServerCredentials.createInsecure(),
  (err, port) => {
    if (err) {
      console.error('Échec de la liaison du serveur:', err);
      return;
    }
    console.log(`Le serveur s'exécute sur le port ${port}`);
  });
console.log(`Microservice de séries TV en cours d'exécution sur le port ${port}`);