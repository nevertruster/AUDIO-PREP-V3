import React, { useState } from 'react';
import useStore from '../../store/useStore';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import Card from '../common/Card';
import Input from '../common/Input';
import Button from '../common/Button';
import type { Technician } from '../../types';

const TechnicianForm: React.FC = () => {
    const { currentUser, addToast, setCurrentUserTechnician } = useStore();
    const [formData, setFormData] = useState({
        firstName: '',
        lastName: '',
        dob: '',
        dni: '',
        city: '',
        phoneNumber: '',
        heightCertification: false,
        drivingLicense: false,
        forkliftLicense: false,
        liftLicense: false,
        willingToDrive: false,
    });
    const [isLoading, setIsLoading] = useState(false);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value,
        }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!currentUser) {
            addToast('You must be logged in.', 'error');
            return;
        }
        setIsLoading(true);
        try {
            const technicianData: Technician = {
                id: currentUser.uid,
                ...formData,
                email: currentUser.email || '',
            };
            await setDoc(doc(db, 'technicians', currentUser.uid), technicianData);
            addToast('Technician profile saved!', 'success');
            setCurrentUserTechnician(technicianData);
        } catch (error) {
            console.error(error);
            addToast('Failed to save profile.', 'error');
        } finally {
            setIsLoading(false);
        }
    };

    const Checkbox: React.FC<{ label: string; name: string; checked: boolean; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void; }> = ({ label, name, checked, onChange }) => (
        <label className="flex items-center space-x-3 cursor-pointer">
            <div className="relative">
                <input type="checkbox" name={name} checked={checked} onChange={onChange} className="sr-only" />
                <div className={`w-5 h-5 rounded border-2 transition ${checked ? 'bg-accent border-accent' : 'bg-inner-component border-component'}`}></div>
                {checked && <svg className="absolute w-4 h-4 text-white top-0.5 left-0.5" viewBox="0 0 24 24"><path fill="currentColor" d="M20.285 2l-11.285 11.567-5.286-5.011-3.714 3.716 9 8.728 15-15.285z"/></svg>}
            </div>
            <span className="text-primary">{label}</span>
        </label>
    );

    return (
        <div className="min-h-screen flex items-center justify-center p-4 bg-gray-100 dark:bg-gray-900">
            <Card className="max-w-2xl w-full">
                <h1 className="text-2xl font-bold text-primary mb-2">Complete Your Technician Profile</h1>
                <p className="text-secondary mb-6">Please provide your details to continue.</p>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <Input label="First Name" name="firstName" value={formData.firstName} onChange={handleChange} required />
                        <Input label="Last Name" name="lastName" value={formData.lastName} onChange={handleChange} required />
                        <Input label="Email" name="email" value={currentUser?.email || ''} disabled />
                        <Input label="Phone Number" name="phoneNumber" type="tel" value={formData.phoneNumber} onChange={handleChange} required />
                        <Input label="Date of Birth" name="dob" type="date" value={formData.dob} onChange={handleChange} required />
                        <Input label="DNI / ID" name="dni" value={formData.dni} onChange={handleChange} required />
                        <Input label="City of Residence" name="city" value={formData.city} onChange={handleChange} required />
                    </div>
                    <div className="space-y-2 pt-4">
                        <Checkbox label="Working at Heights Certification" name="heightCertification" checked={formData.heightCertification} onChange={handleChange} />
                        <Checkbox label="Driving License" name="drivingLicense" checked={formData.drivingLicense} onChange={handleChange} />
                        <Checkbox label="Forklift License" name="forkliftLicense" checked={formData.forkliftLicense} onChange={handleChange} />
                        <Checkbox label="Aerial Lift License" name="liftLicense" checked={formData.liftLicense} onChange={handleChange} />
                        <Checkbox label="Willing to Drive Company Vehicles" name="willingToDrive" checked={formData.willingToDrive} onChange={handleChange} />
                    </div>
                    <div className="pt-4">
                        <Button type="submit" className="w-full" disabled={isLoading}>
                            {isLoading ? 'Saving...' : 'Save Profile'}
                        </Button>
                    </div>
                </form>
            </Card>
        </div>
    );
};

export default TechnicianForm;