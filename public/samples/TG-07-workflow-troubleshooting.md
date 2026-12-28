# TG-07 Workflow Troubleshooting Guide

Version 3 – Status: approved – Audience: all engineers
(Fictional training document from TechPath)

## 4.1 Task not visible

A user does not see an expected task. First confirm that the task is assigned to that user and not to a group.
Then check that the user has read access to the Change Request. Refresh the task list after any change.

## 4.2 Disabled assignee

Message: `WF-2041: Task assignee is disabled`.

The workflow is waiting for a person whose account is disabled. The step does not move by itself, and no reminder
is sent. The Change Request stays in the state UNDER_REVIEW.

Resolution:
1. Confirm in the workflow status which step is waiting and who the assignee is.
2. Ask the process manager to choose a new assignee with the correct role.
3. A manager approves and performs the reassignment.
4. Confirm that the new assignee sees the task.

Do not enable the old account only to complete the task.

## 4.3 Missing required attribute

Message: `WF-2055: Required attribute is empty`.

The step cannot finish because a required attribute of the Change Request has no value. Open the Change Request,
fill in the attribute named in the message, and complete the task again.
