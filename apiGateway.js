// apiGateway.js
const express = require('express');
const { ApolloServer } = require('@apollo/server');
const { expressMiddleware } = require('@as-integrations/express4');
const cors = require('cors');
const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
// Charger les fichiers proto pour les films et les séries TV
const movieProtoPath = 'movie.proto';
const tvShowProtoPath = 'tvShow.proto';
const resolvers = require('./resolvers');
const typeDefs = require('fs').readFileSync('./schema.gql', 'utf8');
// Créer une nouvelle application Express
const app = express();
app.use(cors());
app.use(express.json());

const movieProtoDefinition = protoLoader.loadSync(movieProtoPath, {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true,
});
const tvShowProtoDefinition = protoLoader.loadSync(tvShowProtoPath, {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true,
});
const movieProto = grpc.loadPackageDefinition(movieProtoDefinition).movie;
const tvShowProto = grpc.loadPackageDefinition(tvShowProtoDefinition).tvShow;
// Créer une instance ApolloServer avec le schéma et les résolveurs importés
const server = new ApolloServer({ typeDefs, resolvers });
// Appliquer le middleware ApolloServer à l'application Express
server.start().then(() => {
  app.use('/graphql',
    cors(),
    express.json(),
    expressMiddleware(server),
  );
});

// ==================== ROUTES REST - MOVIES ====================

// Récupérer tous les films
app.get('/movies', (req, res) => {
  const client = new movieProto.MovieService('localhost:50000',
    grpc.credentials.createInsecure());
  client.searchMovies({}, (err, response) => {
    if (err) {
      res.status(500).send(err);
    } else {
      res.json(response.movies);
    }
  });
});

// Récupérer un film par ID
app.get('/movies/:id', (req, res) => {
  const client = new movieProto.MovieService('localhost:50000',
    grpc.credentials.createInsecure());
  const id = req.params.id;
  client.getMovie({ movie_id: id }, (err, response) => {
    if (err) {
      res.status(500).send(err);
    } else {
      res.json(response.movie);
    }
  });
});

// Créer un nouveau film
app.post('/movies', (req, res) => {
  const client = new movieProto.MovieService('localhost:50000',
    grpc.credentials.createInsecure());
  const { title, description } = req.body;
  client.createMovie({ movie: { title, description } }, (err, response) => {
    if (err) {
      res.status(500).send(err);
    } else {
      res.status(201).json(response.movie);
    }
  });
});

// Mettre à jour un film
app.put('/movies/:id', (req, res) => {
  const client = new movieProto.MovieService('localhost:50000',
    grpc.credentials.createInsecure());
  const id = req.params.id;
  const { title, description } = req.body;
  const movie = {};
  if (title) movie.title = title;
  if (description) movie.description = description;
  client.updateMovie({ id, movie }, (err, response) => {
    if (err) {
      res.status(500).send(err);
    } else {
      res.json(response.movie);
    }
  });
});

// Supprimer un film
app.delete('/movies/:id', (req, res) => {
  const client = new movieProto.MovieService('localhost:50000',
    grpc.credentials.createInsecure());
  const id = req.params.id;
  client.deleteMovie({ id }, (err, response) => {
    if (err) {
      res.status(500).send(err);
    } else {
      res.json({ success: response.success });
    }
  });
});

// ==================== ROUTES REST - TV SHOWS ====================

// Récupérer toutes les séries TV
app.get('/tvshows', (req, res) => {
  const client = new tvShowProto.TVShowService('localhost:50052',
    grpc.credentials.createInsecure());
  client.searchTvshows({}, (err, response) => {
    if (err) {
      res.status(500).send(err);
    } else {
      res.json(response.tv_shows);
    }
  });
});

// Récupérer une série TV par ID
app.get('/tvshows/:id', (req, res) => {
  const client = new tvShowProto.TVShowService('localhost:50052',
    grpc.credentials.createInsecure());
  const id = req.params.id;
  client.getTvshow({ tv_show_id: id }, (err, response) => {
    if (err) {
      res.status(500).send(err);
    } else {
      res.json(response.tv_show);
    }
  });
});

// Créer une nouvelle série TV
app.post('/tvshows', (req, res) => {
  const client = new tvShowProto.TVShowService('localhost:50052',
    grpc.credentials.createInsecure());
  const { title, description } = req.body;
  client.createTVShow({ tv_show: { title, description } }, (err, response) => {
    if (err) {
      res.status(500).send(err);
    } else {
      res.status(201).json(response.tv_show);
    }
  });
});

// Mettre à jour une série TV
app.put('/tvshows/:id', (req, res) => {
  const client = new tvShowProto.TVShowService('localhost:50052',
    grpc.credentials.createInsecure());
  const id = req.params.id;
  const { title, description } = req.body;
  const tv_show = {};
  if (title) tv_show.title = title;
  if (description) tv_show.description = description;
  client.updateTVShow({ id, tv_show }, (err, response) => {
    if (err) {
      res.status(500).send(err);
    } else {
      res.json(response.tv_show);
    }
  });
});

// Supprimer une série TV
app.delete('/tvshows/:id', (req, res) => {
  const client = new tvShowProto.TVShowService('localhost:50052',
    grpc.credentials.createInsecure());
  const id = req.params.id;
  client.deleteTVShow({ id }, (err, response) => {
    if (err) {
      res.status(500).send(err);
    } else {
      res.json({ success: response.success });
    }
  });
});

// Démarrer l'application Express
const port = 3000;
app.listen(port, () => {
  console.log(`API Gateway en cours d'exécution sur le port ${port}`);
});