Public Class TicketService
    Private ReadOnly _data As TicketData

    Public Sub New(data As TicketData)
        _data = data
    End Sub

    ''' <summary>Closes a ticket and saves its exact number of hours.</summary>
    Public Sub CloseTicket(number As String)
        Dim entries = _data.WorkEntries(number)
        Dim hours As Double = 0
        For i = 1 To entries.Count - 1
            hours += entries(i)
        Next
        _data.Update(number, "CLOSED", hours)
    End Sub
End Class
