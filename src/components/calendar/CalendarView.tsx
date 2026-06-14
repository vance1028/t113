import WeekView from './WeekView';
import MonthView from './MonthView';
import { useCalendarStore } from '../../store/useCalendarStore';

interface Props {
  onEventClick: (eventId: string, instanceDate: string) => void;
  onCreateRange: (start: string, end: string) => void;
}

export default function CalendarView({ onEventClick, onCreateRange }: Props) {
  const { viewMode } = useCalendarStore();
  if (viewMode === 'week') {
    return <WeekView onEventClick={onEventClick} onCreateRange={onCreateRange} />;
  }
  return <MonthView onEventClick={onEventClick} onCreateRange={onCreateRange} />;
}
