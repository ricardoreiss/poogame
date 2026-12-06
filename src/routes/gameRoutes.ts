import { Router } from 'express'
import { GameController } from '../controllers/gameController'

const router = Router()

router.get('/personagens', GameController.getCharacters)
router.post('/jogo', GameController.createGame)
router.get('/novarodada', GameController.startNextRound)
router.post('/jogo/encerrar', GameController.endGame)
router.post('/acao/:id', GameController.performAction)

export default router
