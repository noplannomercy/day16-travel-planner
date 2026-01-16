// app/(dashboard)/itinerary/page.tsx
'use client'

import { useEffect, useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { formatDate, formatTime } from '@/lib/utils/format';
import type { Itinerary, Trip } from '@/lib/db/schema';

interface GroupedItinerary {
  date: string;
  items: Itinerary[];
}

export default function ItineraryPage() {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [selectedTripId, setSelectedTripId] = useState<string | null>(null);
  const [itineraries, setItineraries] = useState<Itinerary[]>([]);
  const [loading, setLoading] = useState(true);
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  useEffect(() => {
    fetchTrips();
  }, []);

  useEffect(() => {
    if (selectedTripId) {
      fetchItineraries(selectedTripId);
    }
  }, [selectedTripId]);

  const fetchTrips = async () => {
    try {
      const response = await fetch('/api/trips');
      if (!response.ok) throw new Error('Failed to fetch trips');
      const result = await response.json();
      const trips = result.data || [];
      setTrips(trips);
      if (trips.length > 0 && !selectedTripId) {
        setSelectedTripId(trips[0].id);
      }
    } catch (err) {
      console.error('Failed to fetch trips:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchItineraries = async (tripId: string) => {
    try {
      setLoading(true);
      const response = await fetch(`/api/itineraries?tripId=${tripId}`);
      if (!response.ok) throw new Error('Failed to fetch itineraries');
      const result = await response.json();
      setItineraries(result.data || []);
    } catch (err) {
      console.error('Failed to fetch itineraries:', err);
    } finally {
      setLoading(false);
    }
  };

  const groupByDate = (items: Itinerary[]): GroupedItinerary[] => {
    const groups: Record<string, Itinerary[]> = {};
    items.forEach((item) => {
      const date = new Date(item.date).toISOString().split('T')[0];
      if (!groups[date]) {
        groups[date] = [];
      }
      groups[date].push(item);
    });

    return Object.entries(groups)
      .map(([date, items]) => ({
        date,
        items: items.sort((a, b) => a.startTime.localeCompare(b.startTime)),
      }))
      .sort((a, b) => a.date.localeCompare(b.date));
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'bg-red-100 text-red-800';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800';
      case 'low':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getPriorityLabel = (priority: string) => {
    switch (priority) {
      case 'high':
        return '높음';
      case 'medium':
        return '보통';
      case 'low':
        return '낮음';
      default:
        return priority;
    }
  };

  // Filter itineraries
  const filteredItineraries = useMemo(() => {
    let filtered = itineraries;

    // Priority filter
    if (priorityFilter !== 'all') {
      filtered = filtered.filter((item) => item.priority === priorityFilter);
    }

    // Status filter
    if (statusFilter === 'completed') {
      filtered = filtered.filter((item) => item.completed);
    } else if (statusFilter === 'pending') {
      filtered = filtered.filter((item) => !item.completed);
    }

    return filtered;
  }, [itineraries, priorityFilter, statusFilter]);

  const selectedTrip = trips.find((t) => t.id === selectedTripId);
  const groupedItineraries = groupByDate(filteredItineraries);

  if (loading && trips.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">일정을 불러오는 중...</p>
        </div>
      </div>
    );
  }

  if (trips.length === 0) {
    return (
      <Card className="py-12">
        <CardContent className="text-center">
          <div className="text-6xl mb-4">📅</div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            여행을 먼저 만들어주세요
          </h3>
          <p className="text-gray-500 mb-6">
            일정을 관리하려면 먼저 여행을 만들어야 합니다
          </p>
          <Button
            className="bg-blue-600 hover:bg-blue-700"
            onClick={() => alert('여행 만들기는 여행 목록 탭에서 가능합니다!')}
          >
            여행 만들기
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">여행 일정</h2>
          {selectedTrip && (
            <p className="mt-1 text-sm text-gray-500">
              {selectedTrip.name} - {selectedTrip.destination}
            </p>
          )}
        </div>
        <div className="flex gap-3">
          <Button
            variant="outline"
            onClick={() => alert('AI 일정 생성 기능은 곧 구현됩니다!')}
          >
            ✨ AI 일정 생성
          </Button>
          <Button
            className="bg-blue-600 hover:bg-blue-700"
            onClick={() => alert('일정 추가 기능은 곧 구현됩니다!')}
          >
            + 일정 추가
          </Button>
        </div>
      </div>

      {/* Trip Selector */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        {trips.map((trip) => (
          <Button
            key={trip.id}
            variant={selectedTripId === trip.id ? 'default' : 'outline'}
            onClick={() => setSelectedTripId(trip.id)}
            className="whitespace-nowrap"
          >
            {trip.name}
          </Button>
        ))}
      </div>

      {/* Filters */}
      {itineraries.length > 0 && (
        <Card>
          <CardContent className="pt-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  우선순위
                </label>
                <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">전체</SelectItem>
                    <SelectItem value="high">높음</SelectItem>
                    <SelectItem value="medium">보통</SelectItem>
                    <SelectItem value="low">낮음</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  완료 상태
                </label>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">전체</SelectItem>
                    <SelectItem value="pending">예정</SelectItem>
                    <SelectItem value="completed">완료</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-end">
                <div className="text-sm text-gray-600">
                  {filteredItineraries.length}개의 일정 표시 중
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Timeline */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      ) : itineraries.length === 0 ? (
        <Card className="py-12">
          <CardContent className="text-center">
            <div className="text-6xl mb-4">📝</div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              아직 일정이 없습니다
            </h3>
            <p className="text-gray-500 mb-6">
              일정을 추가하거나 AI에게 일정을 생성하도록 요청하세요!
            </p>
            <div className="flex gap-3 justify-center">
              <Button
                variant="outline"
                onClick={() => alert('AI 일정 생성 기능은 곧 구현됩니다!')}
              >
                ✨ AI 일정 생성
              </Button>
              <Button
                className="bg-blue-600 hover:bg-blue-700"
                onClick={() => alert('일정 추가 기능은 곧 구현됩니다!')}
              >
                직접 추가하기
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-8">
          {groupedItineraries.map((group) => (
            <div key={group.date}>
              {/* Date Header */}
              <div className="flex items-center mb-4">
                <div className="bg-blue-600 text-white px-4 py-2 rounded-lg font-semibold">
                  {formatDate(new Date(group.date))}
                </div>
                <div className="flex-1 ml-4 border-t-2 border-gray-200"></div>
              </div>

              {/* Timeline Items */}
              <div className="space-y-4 ml-6">
                {group.items.map((item, idx) => (
                  <div key={item.id} className="flex gap-4">
                    {/* Timeline Dot */}
                    <div className="flex flex-col items-center">
                      <div
                        className={`w-4 h-4 rounded-full ${
                          item.completed ? 'bg-green-500' : 'bg-blue-500'
                        }`}
                      ></div>
                      {idx < group.items.length - 1 && (
                        <div className="w-0.5 flex-1 bg-gray-300 my-1"></div>
                      )}
                    </div>

                    {/* Content */}
                    <Card className="flex-1">
                      <CardHeader className="pb-3">
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <CardTitle className="text-lg">{item.activity}</CardTitle>
                          </div>
                          <Badge className={getPriorityColor(item.priority)}>
                            {getPriorityLabel(item.priority)}
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="flex items-center gap-4 text-sm text-gray-600">
                          <span>
                            ⏰ {formatTime(item.startTime)} - {formatTime(item.endTime)}
                          </span>
                          {item.completed && (
                            <Badge className="bg-green-100 text-green-800">완료</Badge>
                          )}
                        </div>
                        {item.notes && (
                          <p className="text-sm text-gray-600 mt-2">{item.notes}</p>
                        )}
                      </CardContent>
                    </Card>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
