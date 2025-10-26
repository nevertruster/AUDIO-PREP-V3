import React, { useState, useEffect } from 'react';
import useStore from '../../store/useStore';
import Input from '../common/Input';
import Button from '../common/Button';
import type { Technician } from '../../types';

interface TechnicianFormProps {
    technician?: Technician | null;
    onSave: (data: Partial<Technician>) => void;
    onClose: () => void;
    isModal?: boolean;
}

const TechnicianForm: React.FC<TechnicianFormProps> = ({ technician, onSave, onClose, isModal = true }) => {
    const { currentUser } = useStore();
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
    const [photoURL, setPhotoURL] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        if (technician) {
            setFormData({
                firstName: technician.firstName || '',
                lastName: technician.lastName || '',
                dob: technician.dob || '',
                dni: technician.dni || '',
                city: technician.city || '',
                phoneNumber: technician.phoneNumber || '',
                heightCertification: technician.heightCertification || false,
                drivingLicense: technician.drivingLicense || false,
                forkliftLicense: technician.forkliftLicense || false,
                liftLicense: technician.liftLicense || false,
                willingToDrive: technician.willingToDrive || false,
            });
            setPhotoURL(technician.photoURL || null);
        }
    }, [technician]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (event) => {
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement('canvas');
                const MAX_WIDTH = 300;
                let width = img.width;
                let height = img.height;
                if (width > height) {
                    if (width > MAX_WIDTH) { height *= MAX_WIDTH / width; width = MAX_WIDTH; }
                } else {
                    if (height > MAX_WIDTH) { width *= MAX_WIDTH / height; height = MAX_WIDTH; }
                }
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx?.drawImage(img, 0, 0, width, height);
                setPhotoURL(canvas.toDataURL('image/jpeg', 0.8));
            };
            img.src = event.target?.result as string;
        };
        reader.readAsDataURL(file);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        const technicianId = technician?.id || currentUser?.uid;
        if (!technicianId) {
            useStore.getState().addToast('No user identified for saving.', 'error');
            setIsLoading(false);
            return;
        }
        
        const dataToSave: Partial<Technician> = {
            ...formData,
            photoURL: photoURL || ''
        };

        if (!technician) { // It's a new profile for the current user
            dataToSave.id = currentUser?.uid;
            dataToSave.email = currentUser?.email || '';
        }

        await onSave(dataToSave);
        setIsLoading(false);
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

    const formContent = (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input label="First Name" name="firstName" value={formData.firstName} onChange={handleChange} required />
                    <Input label="Last Name" name="lastName" value={formData.lastName} onChange={handleChange} required />
                    <Input label="Email" name="email" value={technician?.email || currentUser?.email || ''} disabled />
                    <Input label="Phone Number" name="phoneNumber" type="tel" value={formData.phoneNumber} onChange={handleChange} required />
                    <Input label="Date of Birth" name="dob" type="date" value={formData.dob} onChange={handleChange} required />
                    <Input label="DNI / ID" name="dni" value={formData.dni} onChange={handleChange} required />
                    <Input label="City of Residence" name="city" value={formData.city} onChange={handleChange} required />
                </div>
                <div className="space-y-4 flex flex-col items-center">
                    <label className="block text-sm font-medium text-secondary mb-1">Profile Photo</label>
                    <div className="w-40 h-40 rounded-full bg-inner-component flex items-center justify-center overflow-hidden border-2 border-component">
                        {photoURL ? (
                            <img src={photoURL} alt="Profile Preview" className="w-full h-full object-cover" />
                        ) : (
                            <span className="text-xs text-secondary">No Photo</span>
                        )}
                    </div>
                    <input type="file" id="photo-upload" accept="image/*" onChange={handleFileChange} className="hidden" />
                    <label htmlFor="photo-upload" className="button-primary text-sm cursor-pointer">
                        Upload Photo
                    </label>
                </div>
            </div>
            <div className="space-y-2 pt-4">
                <Checkbox label="Working at Heights Certification" name="heightCertification" checked={formData.heightCertification} onChange={handleChange} />
                <Checkbox label="Driving License" name="drivingLicense" checked={formData.drivingLicense} onChange={handleChange} />
                <Checkbox label="Forklift License" name="forkliftLicense" checked={formData.forkliftLicense} onChange={handleChange} />
                <Checkbox label="Aerial Lift License" name="liftLicense" checked={formData.liftLicense} onChange={handleChange} />
                <Checkbox label="Willing to Drive Company Vehicles" name="willingToDrive" checked={formData.willingToDrive} onChange={handleChange} />
            </div>
            <div className="pt-4 flex justify-end gap-4">
                {isModal && <Button type="button" onClick={onClose} className="!bg-gray-500 hover:!bg-gray-600">Cancel</Button>}
                <Button type="submit" className="w-full md:w-auto" disabled={isLoading}>
                    {isLoading ? 'Saving...' : 'Save Profile'}
                </Button>
            </div>
        </form>
    );

    if (isModal) {
        return formContent;
    }

    return (
        <div className="min-h-screen flex items-center justify-center p-4 bg-gray-100 dark:bg-gray-900">
            <div className="max-w-4xl w-full bg-component p-8 rounded-lg shadow-xl">
                <h1 className="text-2xl font-bold text-primary mb-2">Complete Your Technician Profile</h1>
                <p className="text-secondary mb-6">Please provide your details to continue.</p>
                {formContent}
            </div>
        </div>
    );
};

export default TechnicianForm;