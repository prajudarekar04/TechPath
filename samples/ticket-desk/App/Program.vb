Imports System.IO

Module Program
    <STAThread>
    Sub Main()
        Application.EnableVisualStyles()
        Application.SetCompatibleTextRenderingDefault(False)
        Application.Run(New TicketForm(TicketData.CreateNew(Path.Combine(Path.GetTempPath(), "ticket-desk.db"))))
    End Sub
End Module
