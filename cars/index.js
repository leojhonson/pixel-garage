import azzurro from './azzurro.js';
import crema from './crema.js';
import rosso from './rosso.js';
import verde from './verde.js';
import botAzzurro from '../bots/azzurro.js';
import botCrema from '../bots/crema.js';
import botRosso from '../bots/rosso.js';
import botVerde from '../bots/verde.js';

/** Order of appearance: the car, the robot inside it, and the move it performs in its film. */
export const CARS = [{ ...verde, bot: botVerde, move: 'hi' }, { ...crema, bot: botCrema, move: 'love' }, { ...rosso, bot: botRosso, move: 'dance' }, { ...azzurro, bot: botAzzurro, move: 'salute' }];
