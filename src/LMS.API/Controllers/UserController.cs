using LMS.Application.DTOs;
using LMS.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LMS.API.Controllers;

[Authorize(Policy = "AdminOnly")]
public class UserController : ApiControllerBase
{
    private readonly IUserService _users;
    private readonly IRoleRepository _roles;

    public UserController(IUserService users, IRoleRepository roles)
    {
        _users = users;
        _roles = roles;
    }

    /// <summary>Lists the available roles (id + name) so a client can assign them.</summary>
    [HttpGet("roles")]
    public async Task<ActionResult<IEnumerable<RoleDto>>> GetRoles(CancellationToken ct)
    {
        var roles = await _roles.GetAllAsync(ct);
        return Ok(roles.OrderBy(r => r.Name).Select(r => new RoleDto { Id = r.Id, Name = r.Name, Description = r.Description }));
    }

    [HttpGet]
    public async Task<ActionResult<PaginatedResult<UserDto>>> GetAll([FromQuery] UserPaginationRequest request, [FromQuery] string? search, CancellationToken ct)
        => Ok(await _users.GetAllAsync(request, search, request.RoleId, request.IsActive, ct));

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<UserDto>> GetById(Guid id, CancellationToken ct)
    {
        var user = await _users.GetByIdAsync(id, ct);
        return user == null ? NotFound() : Ok(user);
    }

    [HttpPost]
    public async Task<ActionResult<UserDto>> Create([FromBody] CreateUserRequest request, CancellationToken ct)
    {
        var user = await _users.CreateAsync(request, ct);
        return CreatedAtAction(nameof(GetById), new { id = user.Id }, user);
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<UserDto>> Update(Guid id, [FromBody] UpdateUserRequest request, CancellationToken ct)
    {
        var user = await _users.UpdateAsync(id, request, ct);
        return user == null ? NotFound() : Ok(user);
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
        => await _users.DeleteAsync(id, ct) ? NoContent() : NotFound();

    [HttpPatch("{id:guid}/toggle-active")]
    public async Task<IActionResult> ToggleActive(Guid id, CancellationToken ct)
        => await _users.ToggleActiveAsync(id, ct) ? Ok() : NotFound();
}
