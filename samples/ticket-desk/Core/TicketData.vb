Imports System.IO
Imports Microsoft.Data.Sqlite

''' <summary>All SQL of the program is here.</summary>
Public Class TicketData
    Private ReadOnly _source As String

    Public Sub New(source As String)
        _source = source
    End Sub

    ''' <summary>Creates a new database file with the tables and the example data.</summary>
    Public Shared Function CreateNew(file As String) As TicketData
        IO.File.Delete(file)
        Dim data As New TicketData($"Data Source={file};Pooling=False")
        Using reader As New StreamReader(GetType(TicketData).Assembly.GetManifestResourceStream("tables.sql"))
            data.Run(reader.ReadToEnd())
        End Using
        Return data
    End Function

    Public Function OpenNumbers() As List(Of String)
        Dim numbers As New List(Of String)
        Using connection = Open(), command = connection.CreateCommand()
            command.CommandText = "SELECT number FROM ticket WHERE state = 'OPEN' ORDER BY number"
            Using reader = command.ExecuteReader()
                While reader.Read()
                    numbers.Add(reader.GetString(0))
                End While
            End Using
        End Using
        Return numbers
    End Function

    Public Function WorkEntries(number As String) As List(Of Double)
        Dim entries As New List(Of Double)
        Using connection = Open(), command = connection.CreateCommand()
            command.CommandText = "SELECT hours FROM work_entry WHERE ticket_number = $number ORDER BY id"
            command.Parameters.AddWithValue("$number", number)
            Using reader = command.ExecuteReader()
                While reader.Read()
                    entries.Add(reader.GetDouble(0))
                End While
            End Using
        End Using
        Return entries
    End Function

    Public Function SavedHours(number As String) As Double
        Using connection = Open(), command = connection.CreateCommand()
            command.CommandText = "SELECT hours FROM ticket WHERE number = $number"
            command.Parameters.AddWithValue("$number", number)
            Return CDbl(command.ExecuteScalar())
        End Using
    End Function

    Public Sub Update(number As String, state As String, hours As Double)
        Using connection = Open(), command = connection.CreateCommand()
            command.CommandText = "UPDATE ticket SET state = $state, hours = $hours WHERE number = $number"
            command.Parameters.AddWithValue("$state", state)
            command.Parameters.AddWithValue("$hours", hours)
            command.Parameters.AddWithValue("$number", number)
            command.ExecuteNonQuery()
        End Using
    End Sub

    Private Sub Run(sql As String)
        Using connection = Open(), command = connection.CreateCommand()
            command.CommandText = sql
            command.ExecuteNonQuery()
        End Using
    End Sub

    Private Function Open() As SqliteConnection
        Dim connection As New SqliteConnection(_source)
        connection.Open()
        Return connection
    End Function
End Class
