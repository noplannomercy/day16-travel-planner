// app/(dashboard)/budget/page.tsx
'use client'

import { useEffect, useState, useMemo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { formatCurrency } from '@/lib/utils/format';
import { BudgetChart } from '@/components/budget/BudgetChart';
import type { Trip, Expense } from '@/lib/db/schema';

interface BudgetSummary {
  totalBudget: number;
  totalSpent: number;
  remaining: number;
  categoryBreakdown: Record<string, number>;
}

function BudgetContent() {
  const searchParams = useSearchParams();
  const tripIdFromUrl = searchParams.get('tripId');

  const [trips, setTrips] = useState<Trip[]>([]);
  const [selectedTripId, setSelectedTripId] = useState<string | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  useEffect(() => {
    fetchTrips();
  }, []);

  useEffect(() => {
    if (selectedTripId) {
      fetchExpenses(selectedTripId);
    }
  }, [selectedTripId]);

  // URL에서 tripId가 있으면 해당 여행 선택
  useEffect(() => {
    if (tripIdFromUrl && trips.length > 0) {
      const tripExists = trips.find((t) => t.id === tripIdFromUrl);
      if (tripExists) {
        setSelectedTripId(tripIdFromUrl);
      }
    }
  }, [tripIdFromUrl, trips]);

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

  const fetchExpenses = async (tripId: string) => {
    try {
      setLoading(true);
      const response = await fetch(`/api/expenses?tripId=${tripId}`);
      if (!response.ok) throw new Error('Failed to fetch expenses');
      const result = await response.json();
      setExpenses(result.data || []);
    } catch (err) {
      console.error('Failed to fetch expenses:', err);
    } finally {
      setLoading(false);
    }
  };

  // Filter expenses
  const filteredExpenses = useMemo(() => {
    if (categoryFilter === 'all') {
      return expenses;
    }
    return expenses.filter((exp) => exp.category === categoryFilter);
  }, [expenses, categoryFilter]);

  const calculateBudgetSummary = (): BudgetSummary => {
    const selectedTrip = trips.find((t) => t.id === selectedTripId);
    const totalBudget = selectedTrip ? parseFloat(selectedTrip.budget) : 0;
    const totalSpent = filteredExpenses.reduce((sum, exp) => sum + parseFloat(exp.amount), 0);
    const remaining = totalBudget - totalSpent;

    const categoryBreakdown: Record<string, number> = {};
    filteredExpenses.forEach((exp) => {
      categoryBreakdown[exp.category] =
        (categoryBreakdown[exp.category] || 0) + parseFloat(exp.amount);
    });

    return {
      totalBudget,
      totalSpent,
      remaining,
      categoryBreakdown,
    };
  };

  const getCategoryLabel = (category: string): string => {
    const labels: Record<string, string> = {
      transport: '교통',
      accommodation: '숙박',
      food: '식비',
      activity: '액티비티',
      shopping: '쇼핑',
      other: '기타',
    };
    return labels[category] || category;
  };

  const getCategoryColor = (category: string): string => {
    const colors: Record<string, string> = {
      transport: '#0088FE',
      accommodation: '#00C49F',
      food: '#FFBB28',
      activity: '#FF8042',
      shopping: '#8884d8',
      other: '#82ca9d',
    };
    return colors[category] || '#999999';
  };

  const selectedTrip = trips.find((t) => t.id === selectedTripId);
  const summary = calculateBudgetSummary();
  const budgetUsagePercent = summary.totalBudget > 0
    ? (summary.totalSpent / summary.totalBudget) * 100
    : 0;

  const chartData = Object.entries(summary.categoryBreakdown).map(
    ([category, amount]) => ({
      category: getCategoryLabel(category),
      amount,
      color: getCategoryColor(category),
    })
  );

  if (loading && trips.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">예산 정보를 불러오는 중...</p>
        </div>
      </div>
    );
  }

  if (trips.length === 0) {
    return (
      <Card className="py-12">
        <CardContent className="text-center">
          <div className="text-6xl mb-4">💰</div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            여행을 먼저 만들어주세요
          </h3>
          <p className="text-gray-500 mb-6">
            예산을 관리하려면 먼저 여행을 만들어야 합니다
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
          <h2 className="text-3xl font-bold text-gray-900">예산 관리</h2>
          {selectedTrip && (
            <p className="mt-1 text-sm text-gray-500">
              {selectedTrip.name} - {selectedTrip.destination}
            </p>
          )}
        </div>
        <div className="flex gap-3">
          <Button
            variant="outline"
            onClick={() => alert('AI 예산 최적화 기능은 곧 구현됩니다!')}
          >
            ✨ AI 예산 최적화
          </Button>
          <Button
            className="bg-blue-600 hover:bg-blue-700"
            onClick={() => alert('지출 추가 기능은 곧 구현됩니다!')}
          >
            + 지출 추가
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

      {/* Category Filter */}
      {expenses.length > 0 && (
        <Card>
          <CardContent className="pt-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  카테고리 필터
                </label>
                <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">전체</SelectItem>
                    <SelectItem value="transport">교통</SelectItem>
                    <SelectItem value="accommodation">숙박</SelectItem>
                    <SelectItem value="food">식비</SelectItem>
                    <SelectItem value="activity">액티비티</SelectItem>
                    <SelectItem value="shopping">쇼핑</SelectItem>
                    <SelectItem value="other">기타</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-end">
                <div className="text-sm text-gray-600">
                  {filteredExpenses.length}개의 지출 표시 중
                  {categoryFilter !== 'all' && ` (${getCategoryLabel(categoryFilter)})`}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Budget Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardDescription>총 예산</CardDescription>
            <CardTitle className="text-3xl">
              {formatCurrency(summary.totalBudget)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>실제 지출</CardDescription>
            <CardTitle className="text-3xl text-blue-600">
              {formatCurrency(summary.totalSpent)}
            </CardTitle>
            <p className="text-sm text-gray-500 mt-1">
              {budgetUsagePercent.toFixed(1)}% 사용
            </p>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>남은 예산</CardDescription>
            <CardTitle
              className={`text-3xl ${
                summary.remaining >= 0 ? 'text-green-600' : 'text-red-600'
              }`}
            >
              {formatCurrency(summary.remaining)}
            </CardTitle>
            {summary.remaining < 0 && (
              <p className="text-sm text-red-500 mt-1">예산 초과!</p>
            )}
          </CardHeader>
        </Card>
      </div>

      {/* Budget Progress Bar */}
      <Card>
        <CardHeader>
          <CardTitle>예산 사용률</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="w-full bg-gray-200 rounded-full h-4 overflow-hidden">
            <div
              className={`h-4 rounded-full transition-all ${
                budgetUsagePercent > 100
                  ? 'bg-red-600'
                  : budgetUsagePercent > 80
                  ? 'bg-yellow-500'
                  : 'bg-green-500'
              }`}
              style={{ width: `${Math.min(budgetUsagePercent, 100)}%` }}
            ></div>
          </div>
          <p className="text-sm text-gray-600 mt-2">
            {budgetUsagePercent.toFixed(1)}% 사용 중
          </p>
        </CardContent>
      </Card>

      {/* Charts */}
      {expenses.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Pie Chart */}
          <Card>
            <CardHeader>
              <CardTitle>카테고리별 지출</CardTitle>
            </CardHeader>
            <CardContent>
              <BudgetChart data={chartData} />
            </CardContent>
          </Card>

          {/* Category Breakdown */}
          <Card>
            <CardHeader>
              <CardTitle>카테고리 상세</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {Object.entries(summary.categoryBreakdown)
                  .sort((a, b) => b[1] - a[1])
                  .map(([category, amount]) => {
                    const percent =
                      summary.totalSpent > 0
                        ? (amount / summary.totalSpent) * 100
                        : 0;
                    return (
                      <div key={category}>
                        <div className="flex justify-between items-center mb-1">
                          <span className="text-sm font-medium">
                            {getCategoryLabel(category)}
                          </span>
                          <span className="text-sm text-gray-600">
                            {formatCurrency(amount)} ({percent.toFixed(1)}%)
                          </span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className="h-2 rounded-full"
                            style={{
                              width: `${percent}%`,
                              backgroundColor: getCategoryColor(category),
                            }}
                          ></div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </CardContent>
          </Card>
        </div>
      ) : (
        <Card className="py-12">
          <CardContent className="text-center">
            <div className="text-6xl mb-4">💳</div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              아직 지출 내역이 없습니다
            </h3>
            <p className="text-gray-500 mb-6">
              지출을 기록하여 예산을 관리하세요
            </p>
            <Button
              className="bg-blue-600 hover:bg-blue-700"
              onClick={() => alert('지출 추가 기능은 곧 구현됩니다!')}
            >
              첫 지출 추가하기
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Recent Expenses */}
      {filteredExpenses.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>
              {categoryFilter === 'all' ? '최근 지출 내역' : `${getCategoryLabel(categoryFilter)} 지출 내역`}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {filteredExpenses
                .sort(
                  (a, b) =>
                    new Date(b.date).getTime() - new Date(a.date).getTime()
                )
                .slice(0, 10)
                .map((expense) => (
                  <div
                    key={expense.id}
                    className="flex justify-between items-center py-2 border-b last:border-0"
                  >
                    <div>
                      <p className="font-medium">{expense.description}</p>
                      <p className="text-sm text-gray-500">
                        {getCategoryLabel(expense.category)} ·{' '}
                        {new Date(expense.date).toLocaleDateString('ko-KR')}
                      </p>
                    </div>
                    <span className="font-semibold">
                      {formatCurrency(parseFloat(expense.amount))}
                    </span>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default function BudgetPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">예산 정보를 불러오는 중...</p>
        </div>
      </div>
    }>
      <BudgetContent />
    </Suspense>
  );
}
