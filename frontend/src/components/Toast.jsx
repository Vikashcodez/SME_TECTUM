import { useData } from '../../context/DataContext';
import { FaCircleCheck } from 'react-icons/fa6';

export default function Toast() {
  const { toast } = useData();
  return (
    <div className={`fixed bottom-7 right-7 bg-gray-900 text-white px-6 py-3.5 rounded-xl font-medium shadow-2xl z-50 flex items-center gap-2.5 transition-transform duration-400 ${toast.show ? 'translate-y-0' : 'translate-y-[120%]'}`}>
      <FaCircleCheck className="text-green-400" /> {toast.msg}
    </div>
  );
}