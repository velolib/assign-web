"use client"

import { useState } from "react"

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { CalendarDays, BookOpen, Clock, Filter, Menu, Plus, Trash2, Code } from "lucide-react"
import { ModeToggle } from "@/components/mode-toggle"
import { Drawer, DrawerContent, DrawerTrigger } from "@/components/ui/drawer"
import { DatePicker } from './components/ui/date-picker'

const API_URL = "https://assign-server.vlocitize.workers.dev/assignments"

function toLocalDateString(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

interface Assignment {
  id: number
  title: string
  subject: string
  class: string
  due_date: string
  created_at: string
}

export default function AssignmentBoard() {
  const queryClient = useQueryClient()

  const { data: assignments = [], isLoading } = useQuery<Assignment[]>({
    queryKey: ["assignments"],
    queryFn: async () => {
      const res = await fetch(API_URL)
      if (!res.ok) throw new Error("Failed to fetch assignments")
      return res.json()
    },
  })

  const createAssignment = useMutation({
    mutationFn: async (assignment: Omit<Assignment, "id" | "created_at">) => {
      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(assignment),
      })
      console.log(assignment)
      if (!res.ok) throw new Error("Failed to create assignment")
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assignments"] })
    },
  })

  const deleteAssignment = useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(`${API_URL}/${id}`, { method: "DELETE" })
      if (!res.ok) throw new Error("Failed to delete assignment")
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assignments"] })
    },
  })

  const [filterSubject, setFilterSubject] = useState<string>("all")
  const [searchTerm, setSearchTerm] = useState<string>("")
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [deleteDialogId, setDeleteDialogId] = useState<number | null>(null)
  const [newAssignment, setNewAssignment] = useState({
    title: "",
    subject: "",
    class: "",
    due_date: "",
  })

  const subjects = Array.from(new Set(assignments.map((a) => a.subject)))

  const availableSubjects = [
    "PPKN",
    "Pendidikan Agama",
    "Bahasa Indonesia",
    "Sejarah",
    "Bahasa Inggris",
    "PJOK",
    "Matematika",
    "Fisika",
    "Biologi",
    "Kimia",
    "Ekonomi",
    "Sosiologi",
    "Geografi",
    "Seni Budaya",
    "Bimbingan Konseling",
    "Bahasa Jerman",
    "Informatika",
    "PKWU",
  ]

  const availableClasses = [
    "X-A",
    "X-B",
    "X-C",
    "X-D",
    "X-E",
    "X-F",
    "X-G",
    "X-H",
    "X-I",
    "X-J",
    "XI-A",
    "XI-B",
    "XI-C",
    "XI-D",
    "XI-E",
    "XI-F",
    "XI-G",
    "XI-H",
    "XI-I",
    "XI-J",
    "XII-A",
    "XII-B",
    "XII-C",
    "XII-D",
    "XII-E",
    "XII-F",
    "XII-G",
    "XII-H",
    "XII-I",
    "XII-J",
  ]

  const filteredAssignments = assignments.filter((assignment) => {
    const matchesSearch =
      assignment.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      assignment.class.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesSubject = filterSubject === "all" || assignment.subject === filterSubject
    return matchesSearch && matchesSubject
  })

  const sortedAssignments = filteredAssignments.sort(
    (a, b) => new Date(a.due_date).getTime() - new Date(b.due_date).getTime(),
  )

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    })
  }

  const getDaysUntilDue = (dueDate: string) => {
    const today = new Date()
    const due = new Date(dueDate)
    const diffTime = due.getTime() - today.getTime()
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    return diffDays
  }

  const getDueDateBadgeVariant = (daysUntil: number) => {
    if (daysUntil < 0) return "destructive"
    if (daysUntil <= 2) return "destructive"
    if (daysUntil <= 7) return "secondary"
    return "outline"
  }


  const isAddDisabled =
    !newAssignment.title.trim() ||
    !newAssignment.subject.trim() ||
    !newAssignment.class.trim() ||
    !newAssignment.due_date.trim()

  const handleAddAssignment = () => {
    if (isAddDisabled) return
    createAssignment.mutate(newAssignment)
    setNewAssignment({
      title: "",
      subject: "",
      class: "",
      due_date: "",
    })
    setIsAddDialogOpen(false)
  }


  const handleDeleteAssignment = (id: number) => {
    deleteAssignment.mutate(id)
    setDeleteDialogId(null)
  }

  if (isLoading) {
    return (
      <div className="px-4 size-full">
        <div className="border-l border-r border-dashed mx-auto h-full container min-h-dvh">
          <div className="flex items-center justify-center h-full">
            <div className="text-center space-y-4">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
              <p className="text-muted-foreground">Loading assignments...</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="px-4 size-full">
      <div className="border-l border-r border-dashed mx-auto h-full container min-h-dvh">
        <div className="mx-auto p-4 border-b border-dashed">
          <div className="bg-card flex items-center rounded-lg border p-4 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center">
              <h1 className="text-xl font-bold text-foreground sm:text-2xl">Assign</h1>
              <span className="mt-1 text-xs text-foreground sm:ml-2 sm:text-sm">
                by{" "}
                <a
                  href="https://velolib.github.io/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-500 underline"
                >
                  malik
                </a>
              </span>
            </div>
            <div className="ml-auto hidden gap-2 md:flex">
              <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="size-4.5" />
                    <span>Add Assignment</span>
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-md">
                  <DialogHeader>
                    <DialogTitle>Add New Assignment</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="title">Assignment Title</Label>
                      <Input
                        id="title"
                        placeholder="Enter assignment title..."
                        value={newAssignment.title}
                        onChange={(e) => setNewAssignment({ ...newAssignment, title: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="subject">Subject</Label>
                      <Select
                        value={newAssignment.subject}
                        onValueChange={(value) => setNewAssignment({ ...newAssignment, subject: value })}
                      >
                        <SelectTrigger className='w-full'>
                          <SelectValue placeholder="Select a subject..." />
                        </SelectTrigger>
                        <SelectContent>
                          {availableSubjects.map((subject) => (
                            <SelectItem key={subject} value={subject}>
                              {subject}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="class">Class</Label>
                      <Select
                        value={newAssignment.class}
                        onValueChange={(value) => setNewAssignment({ ...newAssignment, class: value })}
                      >
                        <SelectTrigger className='w-full'>
                          <SelectValue placeholder="Select a class..." />
                        </SelectTrigger>
                        <SelectContent>
                          {availableClasses.map((classCode) => (
                            <SelectItem key={classCode} value={classCode}>
                              {classCode}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="due_date">Due Date</Label>
                      <DatePicker
                        date={newAssignment.due_date ? new Date(newAssignment.due_date) : undefined}
                        setDate={(date) => setNewAssignment({ ...newAssignment, due_date: date ? toLocalDateString(date) : '' })}
                        className="w-full"
                      />
                    </div>
                    <div className="flex gap-2 pt-4">
                      <Button onClick={handleAddAssignment} className="flex-1" disabled={isAddDisabled}>
                        Add Assignment
                      </Button>
                      <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                        Cancel
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
            <Button variant="outline" asChild className='ml-2 md:flex hidden'>
              <a
                href="https://github.com/velolib/assign-web"
                target="_blank"
                rel="noopener noreferrer"
              >
                <Code className="size-4.5" />
                <span>Source Code</span>
              </a>
            </Button>
            <ModeToggle />
            <div className="ml-2 flex gap-2 md:hidden">
              <Drawer>
                <DrawerTrigger asChild>
                  <Button variant="outline" size="icon">
                    <Menu className="size-5" />
                    <span className="sr-only">Open navigation</span>
                  </Button>
                </DrawerTrigger>
                <DrawerContent className="p-4">
                  <div className="mt-4 flex flex-col gap-2">
                    <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
                      <DialogTrigger asChild>
                        <Button>
                          <Plus className="size-4.5" />
                          <span>Add Assignment</span>
                        </Button>
                      </DialogTrigger>
                    </Dialog>
                    <Button variant="outline" asChild>
                      <a
                        href="https://github.com/velolib/assign-web"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Code className="size-4.5" />
                        <span>Source Code</span>
                      </a>
                    </Button>
                  </div>
                </DrawerContent>
              </Drawer>
            </div>
          </div>
        </div>

        <div className="mx-auto p-4 h-full">
          <div className="w-full max-w-6xl mx-auto space-y-8">
            <div className="text-center space-y-4">
              <h1 className="text-4xl font-bold tracking-tight text-balance text-foreground">
                Track Your
                <span className="text-emerald-600 dark:text-emerald-400"> Academic Assignments</span>
              </h1>
              <p className="text-xl text-muted-foreground text-pretty max-w-2xl mx-auto leading-relaxed">
                Keep track of all your assignments, due dates, and subjects in one organized place. Never miss a
                deadline again.
              </p>
            </div>

            <Card className="pt-0 h-full flex flex-col">
              <CardHeader className="flex items-center gap-2 space-y-0 border-b py-6 sm:flex-row flex-shrink-0">
                <div className="grid flex-1 gap-1">
                  <CardTitle className="flex items-center gap-2">
                    <Filter className="h-5 w-5" />
                    Filter & Search Assignments
                  </CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-4 pt-0">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <div className="flex-1">
                    <Input
                      placeholder="Search assignments or classes..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full"
                    />
                  </div>
                  <Select value={filterSubject} onValueChange={setFilterSubject}>
                    <SelectTrigger className="w-full sm:w-48">
                      <SelectValue placeholder="Filter by subject" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Subjects</SelectItem>
                      {subjects.map((subject) => (
                        <SelectItem key={subject} value={subject}>
                          {subject}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            <div className="space-y-6">
              <div className="text-center">
                <h2 className="text-2xl font-semibold text-balance mb-2">
                  Upcoming Assignments ({sortedAssignments.length})
                </h2>
                <p className="text-muted-foreground">Sorted by due date - stay on top of your deadlines</p>
              </div>

              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {sortedAssignments.map((assignment) => {
                  const daysUntil = getDaysUntilDue(assignment.due_date)
                  return (
                    <Card key={assignment.id} className="hover:shadow-md transition-shadow">
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between gap-2">
                          <CardTitle className="text-lg text-card-foreground text-pretty">{assignment.title}</CardTitle>
                          <div className="flex items-center gap-2">
                            <Badge variant={getDueDateBadgeVariant(daysUntil)} className="shrink-0">
                              {daysUntil < 0
                                ? "Overdue"
                                : daysUntil === 0
                                  ? "Due Today"
                                  : daysUntil === 1
                                    ? "Due Tomorrow"
                                    : `${daysUntil} days`}
                            </Badge>
                            <Dialog open={deleteDialogId === assignment.id} onOpenChange={(open) => setDeleteDialogId(open ? assignment.id : null)}>
                              <DialogTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                  onClick={(e) => { e.stopPropagation(); setDeleteDialogId(assignment.id) }}
                                >
                                  <Trash2 className="h-4 w-4" />
                                  <span className="sr-only">Delete assignment</span>
                                </Button>
                              </DialogTrigger>
                              <DialogContent className="max-w-xs">
                                <DialogHeader>
                                  <DialogTitle>Delete Assignment</DialogTitle>
                                </DialogHeader>
                                <div className="py-2 text-sm">
                                  Are you sure you want to delete <span className="font-semibold">{assignment.title}</span>?
                                </div>
                                <div className="flex gap-2 pt-2">
                                  <Button variant="destructive" className="flex-1" onClick={() => handleDeleteAssignment(assignment.id)}>
                                    Delete
                                  </Button>
                                  <Button variant="outline" className="flex-1" onClick={() => setDeleteDialogId(null)}>
                                    Cancel
                                  </Button>
                                </div>
                              </DialogContent>
                            </Dialog>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <BookOpen className="h-4 w-4" />
                          <span className="font-medium">{assignment.class}</span>
                          <span>•</span>
                          <span>{assignment.subject}</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm">
                          <CalendarDays className="h-4 w-4 text-primary" />
                          <span className="font-medium">Due: {formatDate(assignment.due_date)}</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          <span>Posted: {formatDate(assignment.created_at)}</span>
                        </div>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>

              {sortedAssignments.length === 0 && (
                <div className="text-center py-12">
                  <BookOpen className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No assignments found</h3>
                  <p className="text-muted-foreground">
                    {searchTerm || filterSubject !== "all"
                      ? "Try adjusting your search or filter criteria."
                      : "No assignments have been posted yet."}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
