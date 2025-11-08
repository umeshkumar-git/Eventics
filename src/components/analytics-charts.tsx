'use client'

import { useMemo } from 'react'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement,
} from 'chart.js'
import { Bar, Doughnut, Line } from 'react-chartjs-2'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement
)

interface Registration {
  id: string
  event_id: string
  user_id: string
  attended: boolean
  registered_at: string
  profiles: {
    full_name: string
    email: string
  }
}

interface Event {
  id: string
  title: string
  date: string
  max_participants: number
}

interface AnalyticsChartsProps {
  registrations: Registration[]
  event: Event
}

export function AnalyticsCharts({ registrations, event }: AnalyticsChartsProps) {
  const stats = useMemo(() => {
    const total = registrations.length
    const attended = registrations.filter(r => r.attended).length
    const attendanceRate = total > 0 ? (attended / total) * 100 : 0
    const capacity = event.max_participants
    const capacityUsed = (total / capacity) * 100

    return {
      total,
      attended,
      notAttended: total - attended,
      attendanceRate,
      capacity,
      capacityUsed
    }
  }, [registrations, event])

  const registrationTrend = useMemo(() => {
    const dailyRegistrations = registrations.reduce((acc, reg) => {
      const date = new Date(reg.registered_at).toLocaleDateString()
      acc[date] = (acc[date] || 0) + 1
      return acc
    }, {} as Record<string, number>)

    const sortedDates = Object.keys(dailyRegistrations).sort((a, b) => 
      new Date(a).getTime() - new Date(b).getTime()
    )

    return {
      labels: sortedDates,
      datasets: [
        {
          label: 'Daily Registrations',
          data: sortedDates.map(date => dailyRegistrations[date]),
          backgroundColor: 'rgba(59, 130, 246, 0.5)',
          borderColor: 'rgb(59, 130, 246)',
          borderWidth: 1,
        }
      ]
    }
  }, [registrations])

  const cumulativeTrend = useMemo(() => {
    const dailyRegistrations = registrations.reduce((acc, reg) => {
      const date = new Date(reg.registered_at).toLocaleDateString()
      acc[date] = (acc[date] || 0) + 1
      return acc
    }, {} as Record<string, number>)

    const sortedDates = Object.keys(dailyRegistrations).sort((a, b) => 
      new Date(a).getTime() - new Date(b).getTime()
    )

    let cumulative = 0
    const cumulativeData = sortedDates.map(date => {
      cumulative += dailyRegistrations[date]
      return cumulative
    })

    return {
      labels: sortedDates,
      datasets: [
        {
          label: 'Cumulative Registrations',
          data: cumulativeData,
          backgroundColor: 'rgba(16, 185, 129, 0.5)',
          borderColor: 'rgb(16, 185, 129)',
          borderWidth: 2,
          fill: false,
          tension: 0.1,
        }
      ]
    }
  }, [registrations])

  const attendanceData = {
    labels: ['Attended', 'Not Attended'],
    datasets: [
      {
        data: [stats.attended, stats.notAttended],
        backgroundColor: [
          'rgba(16, 185, 129, 0.8)',
          'rgba(239, 68, 68, 0.8)',
        ],
        borderColor: [
          'rgb(16, 185, 129)',
          'rgb(239, 68, 68)',
        ],
        borderWidth: 1,
      },
    ],
  }

  const capacityData = {
    labels: ['Registered', 'Available'],
    datasets: [
      {
        data: [stats.total, Math.max(0, stats.capacity - stats.total)],
        backgroundColor: [
          'rgba(59, 130, 246, 0.8)',
          'rgba(156, 163, 175, 0.8)',
        ],
        borderColor: [
          'rgb(59, 130, 246)',
          'rgb(156, 163, 175)',
        ],
        borderWidth: 1,
      },
    ],
  }

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top' as const,
      },
    },
  }

  const doughnutOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: 'bottom' as const,
      },
    },
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
      {/* Key Metrics */}
      <div className="md:col-span-2 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Card>
          <CardHeader className="pb-2 px-3 sm:px-6 pt-3 sm:pt-6">
            <CardTitle className="text-xs sm:text-sm font-medium">Total Registrations</CardTitle>
          </CardHeader>
          <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6">
            <div className="text-xl sm:text-2xl font-bold">{stats.total}</div>
            <p className="text-xs text-muted-foreground">
              {stats.capacityUsed.toFixed(1)}% of capacity
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2 px-3 sm:px-6 pt-3 sm:pt-6">
            <CardTitle className="text-xs sm:text-sm font-medium">Attended</CardTitle>
          </CardHeader>
          <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6">
            <div className="text-xl sm:text-2xl font-bold text-green-600">{stats.attended}</div>
            <p className="text-xs text-muted-foreground">
              {stats.attendanceRate.toFixed(1)}% attendance rate
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2 px-3 sm:px-6 pt-3 sm:pt-6">
            <CardTitle className="text-xs sm:text-sm font-medium">Not Attended</CardTitle>
          </CardHeader>
          <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6">
            <div className="text-xl sm:text-2xl font-bold text-red-600">{stats.notAttended}</div>
            <p className="text-xs text-muted-foreground">
              {((stats.notAttended / Math.max(stats.total, 1)) * 100).toFixed(1)}% no-show rate
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2 px-3 sm:px-6 pt-3 sm:pt-6">
            <CardTitle className="text-xs sm:text-sm font-medium">Capacity</CardTitle>
          </CardHeader>
          <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6">
            <div className="text-xl sm:text-2xl font-bold">{stats.capacity}</div>
            <p className="text-xs text-muted-foreground">
              {Math.max(0, stats.capacity - stats.total)} spots remaining
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Registration Trend */}
      {registrationTrend.labels.length > 0 && (
        <Card>
          <CardHeader className="px-3 sm:px-6 pt-3 sm:pt-6">
            <CardTitle className="text-sm sm:text-base">Daily Registrations</CardTitle>
            <CardDescription className="text-xs sm:text-sm">New registrations per day</CardDescription>
          </CardHeader>
          <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6">
            <div className="h-48 sm:h-64">
              <Bar data={registrationTrend} options={chartOptions} />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Cumulative Trend */}
      {cumulativeTrend.labels.length > 0 && (
        <Card>
          <CardHeader className="px-3 sm:px-6 pt-3 sm:pt-6">
            <CardTitle className="text-sm sm:text-base">Cumulative Registrations</CardTitle>
            <CardDescription className="text-xs sm:text-sm">Total registrations over time</CardDescription>
          </CardHeader>
          <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6">
            <div className="h-48 sm:h-64">
              <Line data={cumulativeTrend} options={chartOptions} />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Attendance Breakdown */}
      <Card>
        <CardHeader className="px-3 sm:px-6 pt-3 sm:pt-6">
          <CardTitle className="text-sm sm:text-base">Attendance Status</CardTitle>
          <CardDescription className="text-xs sm:text-sm">Breakdown of attendance vs no-shows</CardDescription>
        </CardHeader>
        <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6">
          <div className="h-48 sm:h-64">
            <Doughnut data={attendanceData} options={doughnutOptions} />
          </div>
        </CardContent>
      </Card>

      {/* Capacity Utilization */}
      <Card>
        <CardHeader className="px-3 sm:px-6 pt-3 sm:pt-6">
          <CardTitle className="text-sm sm:text-base">Capacity Utilization</CardTitle>
          <CardDescription className="text-xs sm:text-sm">Event capacity vs registrations</CardDescription>
        </CardHeader>
        <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6">
          <div className="h-48 sm:h-64">
            <Doughnut data={capacityData} options={doughnutOptions} />
          </div>
        </CardContent>
      </Card>
    </div>
  )
}