Partial Class TicketForm
    Inherits Form

    Friend WithEvents TicketList As ListBox
    Friend WithEvents CloseButton As Button
    Friend WithEvents ResultLabel As Label

    Private Sub InitializeComponent()
        TicketList = New ListBox()
        CloseButton = New Button()
        ResultLabel = New Label()
        SuspendLayout()

        TicketList.Location = New Point(16, 16)
        TicketList.Size = New Size(330, 140)
        TicketList.TabIndex = 0

        CloseButton.Location = New Point(16, 170)
        CloseButton.Size = New Size(140, 36)
        CloseButton.TabIndex = 1
        CloseButton.Text = "Cl&ose ticket"

        ResultLabel.AutoSize = True
        ResultLabel.Location = New Point(16, 222)

        ClientSize = New Size(364, 260)
        Controls.Add(TicketList)
        Controls.Add(CloseButton)
        Controls.Add(ResultLabel)
        Text = "Ticket Desk"
        ResumeLayout(False)
        PerformLayout()
    End Sub
End Class
