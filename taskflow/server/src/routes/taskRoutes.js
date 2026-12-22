import { Router } from 'express';
import { getTasks, createTask, getTask, updateTask, deleteTask, getStats } from '../controllers/taskController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect); // every task route requires a logged-in user

router.route('/').get(getTasks).post(createTask);
router.get('/stats', getStats); // must be above '/:id', or "stats" is read as an id
router.route('/:id').get(getTask).patch(updateTask).delete(deleteTask);

export default router;
