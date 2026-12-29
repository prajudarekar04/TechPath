Public Class TicketForm
    Private ReadOnly _data As TicketData
    Private ReadOnly _service As TicketService

    Public Sub New(data As TicketData)
        InitializeComponent()
        _data = data
        _service = New TicketService(data)
    End Sub

    Private Sub TicketForm_Load(sender As Object, e As EventArgs) Handles MyBase.Load
        ShowOpenTickets()
    End Sub

    Private Sub CloseButton_Click(sender As Object, e As EventArgs) Handles CloseButton.Click
        If TicketList.SelectedItem Is Nothing Then Return

        Dim number = TicketList.SelectedItem.ToString()
        _service.CloseTicket(number)
        ResultLabel.Text = $"{number} closed with {_data.SavedHours(number)} hours"
        ShowOpenTickets()
    End Sub

    Private Sub ShowOpenTickets()
        TicketList.DataSource = _data.OpenNumbers()
    End Sub
End Class
