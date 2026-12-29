Imports System.Globalization
Imports System.IO

Module Program
    ''' <summary>Closes three tickets and compares the saved hours with the work entries.</summary>
    Function Main() As Integer
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture
        Dim data = TicketData.CreateNew(Path.Combine(Path.GetTempPath(), "ticket-desk-check.db"))
        Dim service As New TicketService(data), wrong = 0

        Console.WriteLine("Ticket    Expected   Saved")
        For Each expected In New Dictionary(Of String, Double) From {{"TCK-201", 3}, {"TCK-202", 1.75}, {"TCK-203", 0.25}}
            service.CloseTicket(expected.Key)
            Dim saved = data.SavedHours(expected.Key), ok = Math.Abs(saved - expected.Value) < 0.001
            If Not ok Then wrong += 1
            Console.WriteLine($"{expected.Key}   {expected.Value,8:0.00}{saved,8:0.00}   {If(ok, "OK", "WRONG")}")
        Next
        Return wrong
    End Function
End Module
