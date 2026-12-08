import { Router } from 'express'
import { GameController } from '../controllers/gameController'

const router = Router()

router.get('/personagens', GameController.getCharacters)
router.post('/jogo', GameController.createGame)
router.post('/jogo/:gameId/turno/pular', GameController.skipTurn)
router.post('/jogo/:gameId/encerrar', GameController.endGame)
router.post('/jogo/:gameId/acao/:id', GameController.performAction)

export default router
