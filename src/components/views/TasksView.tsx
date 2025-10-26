import React, { useState } from 'react';
import useStore from '../../store/useStore';
import Card from '../common/Card';
import Button from '../common/Button';
import type { Task, TaskStatus } from '../../types';
import TaskModal from '../tasks/TaskModal';

const TaskCard: React.FC<{ task: Task; onStatusChange: (newStatus: TaskStatus) => void; canUpdate: boolean; }> = ({ task, onStatusChange, canUpdate }) => {
    const { staff } = useStore();
    const assignee = staff.find(s => s.id === task.assigneeId);

    return (
        <div className="bg-inner-component p-3 rounded-lg shadow relative group">
            <p className="font-bold text-primary pr-6">{task.title}</p>
            <div className="flex items-center justify-between mt-2">
                <div className="flex items-center">
                    {assignee?.photoURL ? (
                        <img src={assignee.photoURL} alt={assignee.name} className="w-6 h-6 rounded-full mr-2 object-cover" />
                    ) : (
                        <div className="w-6 h-6 rounded-full bg-gray-500 mr-2 flex items-center justify-center text-white text-xs font-bold">{assignee?.name.charAt(0)}</div>
                    )}
                    <span className="text-xs text-secondary">{task.assigneeName}</span>
                </div>
                {task.dueDate && <span className="text-xs text-secondary">{task.dueDate}</span>}
            </div>
            {canUpdate && (
                <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <select 
                        value={task.status} 
                        onChange={(e) => onStatusChange(e.target.value as TaskStatus)}
                        className="text-xs rounded-md border-gray-600 bg-gray-700 text-white p-1"
                    >
                        <option value="To Do">To Do</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Done">Done</option>
                    </select>
                </div>
            )}
        </div>
    );
};

const TaskColumn: React.FC<{ title: TaskStatus; tasks: Task[]; onStatusChange: (taskId: string, newStatus: TaskStatus) => void; canUpdate: (task: Task) => boolean; }> = ({ title, tasks, onStatusChange, canUpdate }) => (
    <div className="bg-component p-4 rounded-lg flex-1 min-w-[250px]">
        <h3 className="text-lg font-bold text-primary mb-4 capitalize">{title}</h3>
        <div className="space-y-3 h-[60vh] overflow-y-auto pr-2">
            {tasks.map(task => (
                <TaskCard key={task.id} task={task} onStatusChange={(newStatus) => onStatusChange(task.id, newStatus)} canUpdate={canUpdate(task)} />
            ))}
        </div>
    </div>
);

const TasksView: React.FC = () => {
    const { tasks, setTasks, currentUser, isCurrentUserAdmin, eventData } = useStore();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingTask, setEditingTask] = useState<Task | null>(null);

    const columns: TaskStatus[] = ['To Do', 'In Progress', 'Done'];

    const isTeamLead = currentUser?.displayName === eventData.teamLead || (currentUser?.email && eventData.teamLead.includes(currentUser.email));
    const canManageTasks = isCurrentUserAdmin || isTeamLead;

    const handleOpenModal = (task: Task | null = null) => {
        setEditingTask(task);
        setIsModalOpen(true);
    };

    const handleSaveTask = (taskData: Omit<Task, 'id' | 'createdAt' | 'status'>) => {
        if (editingTask) {
            // Update existing task
            setTasks(prev => prev.map(t => t.id === editingTask.id ? { ...editingTask, ...taskData } : t));
        } else {
            // Add new task
            const newTask: Task = {
                ...taskData,
                id: Date.now().toString(),
                createdAt: Date.now(),
                status: 'To Do',
            };
            setTasks(prev => [...prev, newTask]);
        }
    };

    const handleStatusChange = (taskId: string, newStatus: TaskStatus) => {
        setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: newStatus } : t));
    };

    const canUpdateTask = (task: Task): boolean => {
        if (canManageTasks) return true;
        return task.assigneeId === currentUser?.uid;
    };

    return (
        <Card>
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold neon-accent">Task Board</h2>
                {canManageTasks && <Button onClick={() => handleOpenModal()}>Add Task</Button>}
            </div>
            <div className="flex gap-6 overflow-x-auto pb-4">
                {columns.map(status => (
                    <TaskColumn
                        key={status}
                        title={status}
                        tasks={tasks.filter(task => task.status === status)}
                        onStatusChange={handleStatusChange}
                        canUpdate={canUpdateTask}
                    />
                ))}
            </div>
            {isModalOpen && (
                <TaskModal 
                    isOpen={isModalOpen} 
                    onClose={() => setIsModalOpen(false)} 
                    onSave={handleSaveTask} 
                    task={editingTask}
                />
            )}
        </Card>
    );
};

export default TasksView;
