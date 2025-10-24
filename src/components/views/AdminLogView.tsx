import React from 'react';
import useStore from '../../store/useStore';
import Card from '../common/Card';

const AdminLogView: React.FC = () => {
    const { activityLog } = useStore();

    return (
        <Card>
            <h2 className="text-2xl font-bold mb-4 neon-accent">Activity Log</h2>
            <div className="space-y-4">
                {activityLog && activityLog.length > 0 ? (
                    activityLog.map(log => (
                        <div key={log.id} className="bg-inner-component p-3 rounded-lg text-sm">
                            <p><span className="font-bold text-primary">{log.userEmail}</span> {log.action}</p>
                            <p className="text-xs text-secondary">{new Date(log.timestamp).toLocaleString()}</p>
                        </div>
                    ))
                ) : (
                    <p className="text-secondary text-center py-8">No activity recorded yet.</p>
                )}
            </div>
        </Card>
    );
};

export default AdminLogView;
