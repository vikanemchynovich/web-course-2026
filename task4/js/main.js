'use strict';

import { GameModel } from './model.js';
import { GameView } from './view.js';
import { GameController } from './controller.js';

const model = new GameModel();
const view = new GameView();
const controller = new GameController(model, view);

controller.init();